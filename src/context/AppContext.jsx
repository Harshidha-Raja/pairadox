import { useAuth } from './AuthContext'
import { getDetails } from '../lib/profileDetails'
import { stickersToQuizState } from '../lib/stickerSync'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { INITIAL_ROOMS, LEGACY_ROOM_IDS } from '../data/mockRooms'
import { INITIAL_LIVING_DATA, INITIAL_REPORTS } from '../data/mockSocial'
import { simulateReplyText } from '../services/api'
import {
  clearPersistedState,
  loadPersistedState,
  loadThemePreference,
  savePersistedState,
  saveThemePreference,
} from '../services/storage'

const GUEST_USER = {
  id: 'guest',
  name: 'Student',
  college: 'SRM Institute of Science and Technology (KTR)',
  course: 'SRM KTR',
  locality: '',
  localities: [],
  roomType: '',
  roomTypes: [],
  budgetMin: undefined,
  budgetMax: undefined,
  moveInDate: '',
  bio: '',
  interests: [],
  languages: [],
  lifestyle: {},
  importance: {},
  isMinor: false,
  guardianManaged: false,
  avatar: {
    bg: '#FFE0EB',
    ring: '#ff3b6b',
    skin: '#D49A6A',
    hair: '#1E293B',
    hairStyle: 'short-wave',
    shirt: '#ff3b6b',
    accessory: 'none',
  },
}

const isLegacyDemoId = (id) => typeof id === 'string' && id.startsWith('u-')

const AppContext = createContext(null)

const VALID_ROUTES = new Set([
  'landing',
  'auth',
  'profile',
  'quiz',
  'matches',
  'requests',
  'dashboard',
  'explore',
  'compare',
  'rooms',
  'my-listings',
  'admin-listings',
  'admin/listings',
  'submit',
  'list-property',
  'calculator',
  'messages',
  'living',
  'saved',
  'settings',
  'moderation',
])

function getInitialRoute() {
  if (typeof window === 'undefined') return 'landing'
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '')
  return VALID_ROUTES.has(hash) ? hash : 'landing'
}

function makePairKey(idA, idB) {
  return [idA, idB].sort().join('__')
}

function buildSeedState() {
  return {
    isAuthenticated: false,
    activeUserId: null,
    profiles: [],
    rooms: INITIAL_ROOMS,
    roomFeedback: {},
    requests: [],
    messages: [],
    notifications: [],
    savedProfileIds: [],
    savedRoomIds: [],
    recentlyViewedIds: [],
    savedSearches: [],
    compareIds: [],
    blockedUserIds: [],
    living: INITIAL_LIVING_DATA,
    reports: INITIAL_REPORTS,
    accountSettings: {
      isVisible: true,
      emailAlerts: true,
      matchAlerts: true,
      messageAlerts: true,
      vacancyAlerts: true,
      guardianManagedOverride: false,
    },
  }
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(loadThemePreference)
  const [route, setRoute] = useState(getInitialRoute)
  const [pendingSmartQuery, setPendingSmartQuery] = useState('')
  const [calcPrefill, setCalcPrefill] = useState(null)
  const [thread,setThread]=useState(null)
  const [pendingIntent,setPendingIntent] = useState(null)
  const [toasts, setToasts] = useState([])
  const [notifOpen, setNotifOpen] = useState(false)
  const [infoModal, setInfoModal] = useState(null) // 'about' | 'help' | 'privacy' | 'contact' | null

  const [state, setState] = useState(() => {
    const persisted = loadPersistedState()
    if (persisted) {
      // Strip all legacy demo profiles and references from previously cached local state.
      const savedRooms = Array.isArray(persisted.rooms) ? persisted.rooms : []
      const hasLegacyRooms = savedRooms.some(room => LEGACY_ROOM_IDS.includes(room.id))
      const rooms = (hasLegacyRooms || !savedRooms.length
        ? [
            ...INITIAL_ROOMS,
            ...savedRooms.filter(
              room => !LEGACY_ROOM_IDS.includes(room.id) && !INITIAL_ROOMS.some(seed => seed.id === room.id)
            ),
          ]
        : savedRooms
      ).map((room) => {
        const seed = INITIAL_ROOMS.find(item => item.id === room.id)
        if (!seed) return room
        return {
          ...room,
          ...('useGooglePhotos' in room ? {} : { useGooglePhotos: seed.useGooglePhotos }),
          ...('googlePlaceQuery' in room ? {} : { googlePlaceQuery: seed.googlePlaceQuery }),
          ...('coordinates' in room ? {} : { coordinates: seed.coordinates }),
          ...('googleMapsUrl' in room ? {} : { googleMapsUrl: seed.googleMapsUrl }),
        }
      })
      const cleanIds = (list) => (Array.isArray(list) ? list.filter((id) => !isLegacyDemoId(id)) : [])
      const requests = Array.isArray(persisted.requests)
        ? persisted.requests.filter((r) => !isLegacyDemoId(r.fromId) && !isLegacyDemoId(r.toId))
        : []
      const messages = Array.isArray(persisted.messages)
        ? persisted.messages.filter((m) => !isLegacyDemoId(m.senderId))
        : []
      return {
        ...buildSeedState(),
        ...persisted,
        profiles: [],
        rooms,
        requests,
        messages,
        savedProfileIds: cleanIds(persisted.savedProfileIds),
        recentlyViewedIds: cleanIds(persisted.recentlyViewedIds),
        compareIds: cleanIds(persisted.compareIds),
        blockedUserIds: cleanIds(persisted.blockedUserIds),
        savedRoomIds: Array.isArray(persisted.savedRoomIds)
          ? persisted.savedRoomIds.filter(id => !LEGACY_ROOM_IDS.includes(id))
          : [],
      }
    }
    return buildSeedState()
  })

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    saveThemePreference(theme)
  }, [theme])

  // Persist demo state to localStorage
  useEffect(() => {
    savePersistedState(state)
  }, [state])

  // Sync hash navigation
  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialRoute()
      setRoute(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const showToast = useCallback((message, variant = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const navigate = useCallback((nextRoute, options = {}) => {
    if (options.anchor) {
      if (window.location.hash !== '#/landing' && window.location.hash !== '') {
        window.location.hash = '#/landing'
        setRoute('landing')
        window.setTimeout(() => {
          document.getElementById(options.anchor)?.scrollIntoView({ behavior: 'smooth' })
        }, 120)
      } else {
        document.getElementById(options.anchor)?.scrollIntoView({ behavior: 'smooth' })
      }
      return
    }
    if (!VALID_ROUTES.has(nextRoute)) return
    setThread(options.thread || null)
    if(options.intent) setPendingIntent(options.intent)
    if (options.calcPrefill) {
      setCalcPrefill(options.calcPrefill)
    }
    setRoute(nextRoute)
    const baseHash = nextRoute === 'landing' ? '#/' : `#/${nextRoute}`
    const targetHash = nextRoute === 'rooms' && options.roomId
      ? `${baseHash}?${new URLSearchParams({
          ...(options.roomKind ? { type: options.roomKind === 'flat' ? 'flats' : 'rooms' } : {}),
          room: options.roomId,
        }).toString()}`
      : baseHash
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash
    }
    if (options.smartQuery !== undefined) {
      setPendingSmartQuery(options.smartQuery)
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const { user, profile } = useAuth()
  const currentUser = useMemo(() => {
    if (!user) return GUEST_USER
    const saved = getDetails(user)
    const isMinor = Number.isInteger(saved.age) && saved.age < 18
    const color = saved.avatarColor
    return {
      ...GUEST_USER,
      ...saved,
      id: user.id,
      name: profile?.display_name || saved.name || user.email?.split('@')[0] || 'Student',
      bio: profile?.note || saved.bio || '',
      isMinor,
      guardianManaged: isMinor,
      gender: saved.gender === 'private' ? null : (profile?.gender || saved.gender || null),
      languages: Array.isArray(profile?.languages) && profile.languages.length ? profile.languages : (saved.languages || []),
      avatar: color ? { ...GUEST_USER.avatar, ring: color, shirt: color } : GUEST_USER.avatar,
      photos: profile?.photos || [],
      photoUrl: profile?.avatar_url || '',
      lookingFor: saved.lookingFor || '',
      ...stickersToQuizState(profile?.stickers),
    }
  }, [user, profile])

  // Demo profiles are fully removed; pages load real students directly from Supabase.
  const otherProfiles = useMemo(() => [], [])

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  )

  const unreadMessagesCount = useMemo(
    () =>
      state.messages.filter(
        (m) =>
          m.senderId !== state.activeUserId &&
          m.pairKey.includes(state.activeUserId) &&
          !m.readBy?.includes(state.activeUserId)
      ).length,
    [state.messages, state.activeUserId]
  )

  const incomingRequestsCount = useMemo(
    () =>
      state.requests.filter(
        (r) => r.toId === state.activeUserId && r.status === 'pending'
      ).length,
    [state.requests, state.activeUserId]
  )

  const addNotification = useCallback((notif) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `n-${Date.now()}`,
          timestamp: new Date().toISOString(),
          read: false,
          ...notif,
        },
        ...prev.notifications,
      ].slice(0, 30),
    }))
  }, [])

  // --- Auth & Account Actions ---
  const switchDemoAccount = useCallback(
    (userId) => {
      const target = state.profiles.find((p) => p.id === userId)
      if (!target) return
      setPendingIntent(null)
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        activeUserId: userId,
      }))
      showToast(
        `Switched to demo account: ${target.name}${target.isMinor ? ' (Under-18 Guardian Mode)' : ''}`,
        'success'
      )
    },
    [state.profiles, showToast]
  )

  const loginDemo = useCallback(
    (email) => {
      const match = state.profiles.find((p) =>
        email && p.name.toLowerCase().includes(email.split('@')[0].toLowerCase())
      )
      const chosen = match || state.profiles[0]
      if (!chosen) {
        navigate('auth')
        return
      }
      setState(prev=>({...prev,isAuthenticated:true,activeUserId:chosen.id,profiles:pendingIntent?
        prev.profiles.map(p=>p.id===chosen.id?{...p,lookingFor:pendingIntent,searchIntent:pendingIntent}:p):prev.profiles}))
      setPendingIntent(null)
      showToast(`Welcome back, ${chosen.name}!`, 'success')
      navigate('dashboard')
    },
    [state.profiles, showToast, navigate, pendingIntent]
  )

  const signUpDemo = useCallback(
    ({ name, email, college, age }) => {
      const numAge = Number(age) || 19
      const isMinor = numAge < 18
      const newId = `u-demo-${Date.now()}`
      const localPart = email?.split('@')[0] || 'st'
      const domainPart = email?.split('@')[1] || 'college.edu.in'
      const newProfile = {
        id: newId,
        name: name.trim(),
        age: numAge,
        isMinor,
        guardianManaged: isMinor,
        avatar: {
          bg: isMinor ? '#EDE9FE' : '#FFEDD5',
          ring: isMinor ? '#A78BFA' : '#FF642E',
          skin: '#D49A6A',
          hair: '#1E293B',
          hairStyle: 'short-wave',
          shirt: isMinor ? '#A78BFA' : '#2563EB',
          accessory: 'none',
        },
        college: college || 'SRM IST Kattankulathur',
        course: 'New Student Member',
        locality: 'Kattankulathur',
        commuteMins: 10,
        budgetMin: 5000,
        budgetMax: 8500,
        moveInDate: '2027-01-15',
        roomType: 'Twin Sharing',
        lookingFor: pendingIntent || 'both',
        searchIntent: pendingIntent,
        bio: '',
        interests: [],
        collegeEmailStatus: 'unverified-demo',
        emailHint: `${localPart.slice(0, 2)}•••••@${domainPart}`,
        element: 'blend',
        createdAt: new Date().toISOString(),
        lifestyle: {},
        importance: {
          sleep: 'flexible',
          noise: 'flexible',
          cleanliness: 'important',
          guests: 'flexible',
          groceries: 'flexible',
        },
        dailySchedule: [
          { label: 'Sleep', start: 0, end: 7.5, type: 'sleep' },
          { label: 'Classes', start: 9, end: 15.5, type: 'class' },
          { label: 'Study', start: 19, end: 21.5, type: 'study' },
        ],
      }
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        activeUserId: newId,
        profiles: [newProfile, ...prev.profiles],
      }))
      showToast('Account created in Demo Mode! College email stays unverified until backend confirms.', 'success')
      setPendingIntent(null)
      navigate('profile')
    },
    [showToast, navigate, pendingIntent]
  )

  const logoutDemo = useCallback(() => {
    setState((prev) => ({ ...prev, isAuthenticated: false }))
    showToast('Signed out of demo session.', 'info')
    navigate('auth')
  }, [showToast, navigate])

  const deleteAccountDemo = useCallback(() => {
    const fresh = buildSeedState()
    clearPersistedState()
    setState({ ...fresh, isAuthenticated: false })
    showToast('Demo account data cleared and reset.', 'info')
    navigate('landing')
  }, [showToast, navigate])

  const resetDemo = useCallback(() => {
    clearPersistedState()
    setState(buildSeedState())
    showToast('Demo data restored to original seed state.', 'success')
  }, [showToast])

  // --- Profile & Quiz ---
  const updateProfile = useCallback(
    (patch) => {
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeUserId ? { ...p, ...patch } : p
        ),
      }))
    },
    []
  )

  const updateQuizAnswer = useCallback((questionId, value, importance) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== prev.activeUserId) return p
        return {
          ...p,
          lifestyle: {
            ...p.lifestyle,
            ...(value !== undefined ? { [questionId]: value } : {}),
          },
          importance: {
            ...p.importance,
            ...(importance !== undefined ? { [questionId]: importance } : {}),
          },
        }
      }),
    }))
  }, [])

  const recordProfileView = useCallback((profileId) => {
    if (!profileId || profileId === state.activeUserId) return
    setState((prev) => ({
      ...prev,
      recentlyViewedIds: [
        profileId,
        ...prev.recentlyViewedIds.filter((id) => id !== profileId),
      ].slice(0, 8),
    }))
  }, [state.activeUserId])

  // --- Saved items ---
  const toggleSaveProfile = useCallback(
    (profileId) => {
      setState((prev) => {
        const exists = prev.savedProfileIds.includes(profileId)
        showToast(exists ? 'Removed from saved roommates.' : 'Saved roommate!', exists ? 'info' : 'success')
        return {
          ...prev,
          savedProfileIds: exists
            ? prev.savedProfileIds.filter((id) => id !== profileId)
            : [profileId, ...prev.savedProfileIds],
        }
      })
    },
    [showToast]
  )

  const toggleSaveRoom = useCallback(
    (roomId) => {
      setState((prev) => {
        const exists = prev.savedRoomIds.includes(roomId)
        showToast(exists ? 'Removed from saved rooms.' : 'Saved room listing!', exists ? 'info' : 'success')
        return {
          ...prev,
          savedRoomIds: exists
            ? prev.savedRoomIds.filter((id) => id !== roomId)
            : [roomId, ...prev.savedRoomIds],
        }
      })
    },
    [showToast]
  )

  const saveSearch = useCallback(
    (query) => {
      const cleaned = query.trim()
      if (!cleaned) return
      setState((prev) => {
        if (prev.savedSearches.some((s) => s.query.toLowerCase() === cleaned.toLowerCase())) {
          showToast('Search already saved.', 'info')
          return prev
        }
        showToast('Search saved to your favourites!', 'success')
        return {
          ...prev,
          savedSearches: [
            { id: `ss-${Date.now()}`, query: cleaned, createdAt: new Date().toISOString() },
            ...prev.savedSearches,
          ].slice(0, 12),
        }
      })
    },
    [showToast]
  )

  const removeSavedSearch = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      savedSearches: prev.savedSearches.filter((s) => s.id !== id),
    }))
  }, [])

  // --- Compare ---
  const toggleCompareProfile = useCallback(
    (profileId) => {
      setState((prev) => {
        const exists = prev.compareIds.includes(profileId)
        if (exists) {
          return { ...prev, compareIds: prev.compareIds.filter((id) => id !== profileId) }
        }
        if (prev.compareIds.length >= 3) {
          showToast('Compare supports up to 3 roommates at once.', 'info')
          return prev
        }
        showToast('Added to comparison tray.', 'success')
        return { ...prev, compareIds: [...prev.compareIds, profileId] }
      })
    },
    [showToast]
  )

  // --- Requests & Chat ---
  const getRequestWithUser = useCallback(
    (targetId) => {
      return (
        state.requests.find(
          (r) =>
            (r.fromId === state.activeUserId && r.toId === targetId) ||
            (r.fromId === targetId && r.toId === state.activeUserId)
        ) || null
      )
    },
    [state.requests, state.activeUserId]
  )

  const sendMatchRequest = useCallback(
    (toId, note = '') => {
      const target = state.profiles.find((p) => p.id === toId)
      if (!target) return { ok: false }

      // Under-18 protection guard
      if (currentUser?.isMinor && !target.isMinor) {
        showToast(
          'Under-18 accounts use guardian/institution-managed flows and cannot directly contact unknown adults.',
          'warning'
        )
        return { ok: false, minorBlocked: true }
      }
      if (!currentUser?.isMinor && target.isMinor) {
        showToast(
          'This student uses an under-18 guardian-managed profile. Direct requests are restricted.',
          'warning'
        )
        return { ok: false, minorBlocked: true }
      }

      const existing = state.requests.find(
        (r) =>
          (r.fromId === state.activeUserId && r.toId === toId) ||
          (r.fromId === toId && r.toId === state.activeUserId)
      )
      if (existing) {
        showToast('A request or connection already exists with this student.', 'info')
        return { ok: false, duplicate: true }
      }

      const newReq = {
        id: `req-${Date.now()}`,
        fromId: state.activeUserId,
        toId,
        status: 'pending',
        note: note.trim() || `Hi ${target.name.split(' ')[0]}! Would love to compare roommate preferences.`,
        createdAt: new Date().toISOString(),
      }

      setState((prev) => ({
        ...prev,
        requests: [newReq, ...prev.requests],
      }))
      addNotification({
        type: 'request',
        title: `Request sent to ${target.name}`,
        body: 'Messaging unlocks once both sides accept.',
        route: 'messages',
      })
      showToast(`Match request sent to ${target.name}!`, 'success')
      return { ok: true }
    },
    [state.profiles, state.requests, state.activeUserId, currentUser, showToast, addNotification]
  )

  const respondToRequest = useCallback(
    (requestId, action) => {
      const req = state.requests.find((r) => r.id === requestId)
      if (!req) return
      if (action === 'cancel') {
        setState((prev) => ({
          ...prev,
          requests: prev.requests.filter((r) => r.id !== requestId),
        }))
        showToast('Request cancelled.', 'info')
        return
      }
      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((r) =>
          r.id === requestId ? { ...r, status: action } : r
        ),
      }))
      const other = state.profiles.find((p) => p.id === (req.fromId === state.activeUserId ? req.toId : req.fromId))
      if (action === 'accepted' && other) {
        addNotification({
          type: 'request',
          title: `Match accepted with ${other.name}!`,
          body: 'You can now chat and plan your shared space.',
          route: 'messages',
        })
        showToast(`Connected with ${other.name}! Messaging is now unlocked.`, 'success')
      } else {
        showToast('Request declined.', 'info')
      }
    },
    [state.requests, state.profiles, state.activeUserId, showToast, addNotification]
  )

  const sendMessage = useCallback(
    (recipientId, text) => {
      const cleaned = text.trim()
      if (!cleaned) return
      const req = state.requests.find(
        (r) =>
          r.status === 'accepted' &&
          ((r.fromId === state.activeUserId && r.toId === recipientId) ||
            (r.fromId === recipientId && r.toId === state.activeUserId))
      )
      if (!req) {
        showToast('Messaging is only available after mutual acceptance.', 'warning')
        return
      }
      const pairKey = makePairKey(state.activeUserId, recipientId)
      const msg = {
        id: `m-${Date.now()}`,
        pairKey,
        senderId: state.activeUserId,
        text: cleaned,
        timestamp: new Date().toISOString(),
        readBy: [state.activeUserId],
      }
      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, msg],
      }))

      // Simulated fictional reply after a brief delay
      const recipient = state.profiles.find((p) => p.id === recipientId)
      const replyText = simulateReplyText(recipient, cleaned)
      window.setTimeout(() => {
        setState((prev) => {
          const stillConnected = prev.requests.some(
            (r) =>
              r.status === 'accepted' &&
              ((r.fromId === prev.activeUserId && r.toId === recipientId) ||
                (r.fromId === recipientId && r.toId === prev.activeUserId))
          )
          if (!stillConnected) return prev
          return {
            ...prev,
            messages: [
              ...prev.messages,
              {
                id: `m-sim-${Date.now()}`,
                pairKey,
                senderId: recipientId,
                text: replyText,
                timestamp: new Date().toISOString(),
                readBy: [recipientId],
                simulated: true,
              },
            ],
          }
        })
      }, 1300)
    },
    [state.requests, state.activeUserId, state.profiles, showToast]
  )

  const markConversationRead = useCallback((otherUserId) => {
    const pairKey = makePairKey(state.activeUserId, otherUserId)
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.pairKey === pairKey && !m.readBy?.includes(prev.activeUserId)
          ? { ...m, readBy: [...(m.readBy || []), prev.activeUserId] }
          : m
      ),
    }))
  }, [state.activeUserId])

  // --- Block & Report ---
  const blockUser = useCallback(
    (userId) => {
      const target = state.profiles.find((p) => p.id === userId)
      setState((prev) => ({
        ...prev,
        blockedUserIds: prev.blockedUserIds.includes(userId)
          ? prev.blockedUserIds
          : [...prev.blockedUserIds, userId],
        requests: prev.requests.filter((r) => r.fromId !== userId && r.toId !== userId),
        compareIds: prev.compareIds.filter((id) => id !== userId),
      }))
      showToast(`Blocked ${target?.name || 'user'}. You can unblock anytime in Settings.`, 'info')
    },
    [state.profiles, showToast]
  )

  const unblockUser = useCallback(
    (userId) => {
      setState((prev) => ({
        ...prev,
        blockedUserIds: prev.blockedUserIds.filter((id) => id !== userId),
      }))
      showToast('User unblocked.', 'success')
    },
    [showToast]
  )

  const submitReport = useCallback(
    ({ targetType, targetId, targetTitle, reason, details }) => {
      const report = {
        id: `rep-${Date.now()}`,
        targetType,
        targetId,
        targetTitle,
        reason,
        details: details?.trim() || 'Submitted via demo safety flow.',
        reportedBy: currentUser?.name || 'Student Member',
        status: 'open',
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        reports: [report, ...prev.reports],
      }))
      showToast('Report submitted to the moderation queue.', 'success')
    },
    [currentUser, showToast]
  )

  const updateReportStatus = useCallback((reportId, status) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
    }))
    showToast(`Report marked as ${status}.`, 'success')
  }, [showToast])

  // --- Rooms CRUD ---
  const updateFeedback = useCallback((roomId, update) => {
    setState(prev => {
      if (!prev.isAuthenticated || !prev.rooms.some(r => r.id === roomId)) return prev
      const previous = prev.roomFeedback[roomId] || { ratings: {}, comments: [] }
      const next = update(previous, prev.activeUserId)
      return { ...prev, roomFeedback: { ...prev.roomFeedback, [roomId]: next } }
    })
  }, [])

  const addOrUpdateRoom = useCallback(
    (roomData) => {
      setState((prev) => {
        const exists = prev.rooms.some((r) => r.id === roomData.id)
        if (exists) {
          return {
            ...prev,
            rooms: prev.rooms.map((r) => (r.id === roomData.id ? { ...r, ...roomData } : r)),
          }
        }
        const created = {
          ...roomData,
          id: `r-${Date.now()}`,
          postedById: prev.activeUserId,
          postedAt: new Date().toISOString(),
          isFilled: Number(roomData.availableBeds) <= 0,
        }
        addNotification({
          type: 'room',
          title: `New listing: ${created.title}`,
          body: `${created.locality} · ₹${Number(created.monthlyRent).toLocaleString('en-IN')}/mo`,
          route: 'rooms',
        })
        return {
          ...prev,
          rooms: [created, ...prev.rooms],
        }
      })
      showToast(roomData.id ? 'Listing updated!' : 'Listing published in demo mode!', 'success')
    },
    [showToast, addNotification]
  )

  const toggleRoomFilled = useCallback(
    (roomId) => {
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) => {
          if (r.id !== roomId) return r
          const nextFilled = !r.isFilled
          addNotification({
            type: 'vacancy',
            title: nextFilled ? 'Listing marked filled' : 'Listing reopened',
            body: `${r.title} is now ${nextFilled ? 'hidden from open search' : 'visible to students'}.`,
            route: 'rooms',
          })
          return {
            ...r,
            isFilled: nextFilled,
            availableBeds: nextFilled ? 0 : Math.max(1, r.totalBeds - 1 || 1),
          }
        }),
      }))
      showToast('Room vacancy status updated.', 'success')
    },
    [showToast, addNotification]
  )

  // --- Notifications ---
  const markNotificationRead = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }))
    showToast('All notifications marked read.', 'info')
  }, [showToast])

  // --- Living Together ---
  const updateLiving = useCallback((updater) => {
    setState((prev) => ({
      ...prev,
      living: typeof updater === 'function' ? updater(prev.living) : { ...prev.living, ...updater },
    }))
  }, [])

  const updateSettings = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      accountSettings: { ...prev.accountSettings, ...patch },
    }))
    showToast('Preferences saved.', 'success')
  }, [showToast])

  const value = {
    theme,
    toggleTheme,
    route,
    navigate,
    thread,
    pendingSmartQuery,
    setPendingSmartQuery,
    calcPrefill,
    clearCalcPrefill: () => setCalcPrefill(null),
    toasts,
    showToast,
    dismissToast,
    notifOpen,
    setNotifOpen,
    infoModal,
    setInfoModal,
    isAuthenticated: state.isAuthenticated,
    currentUser,
    profiles: state.profiles,
    otherProfiles,
    rooms: state.rooms,
    roomFeedback: state.roomFeedback,
    updateFeedback,
    requests: state.requests,
    messages: state.messages,
    notifications: state.notifications,
    unreadNotificationsCount,
    unreadMessagesCount,
    incomingRequestsCount,
    savedProfileIds: state.savedProfileIds,
    savedRoomIds: state.savedRoomIds,
    recentlyViewedIds: state.recentlyViewedIds,
    savedSearches: state.savedSearches,
    compareIds: state.compareIds,
    blockedUserIds: state.blockedUserIds,
    living: state.living,
    reports: state.reports,
    accountSettings: state.accountSettings,
    // actions
    switchDemoAccount,
    loginDemo,
    signUpDemo,
    logoutDemo,
    deleteAccountDemo,
    resetDemo,
    updateProfile,
    updateQuizAnswer,
    recordProfileView,
    toggleSaveProfile,
    toggleSaveRoom,
    saveSearch,
    removeSavedSearch,
    toggleCompareProfile,
    getRequestWithUser,
    sendMatchRequest,
    respondToRequest,
    sendMessage,
    markConversationRead,
    blockUser,
    unblockUser,
    submitReport,
    updateReportStatus,
    addOrUpdateRoom,
    toggleRoomFilled,
    markNotificationRead,
    markAllNotificationsRead,
    updateLiving,
    updateSettings,
    makePairKey,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
