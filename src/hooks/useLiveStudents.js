import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  fetchContactsForUsers,
  fetchMyConnections,
  fetchOtherProfiles,
  getFriendlyConnectionError,
  sendConnectionRequest,
  toPublicStudentProfile,
} from '../lib/connections'
import { getDetails } from '../lib/profileDetails'
import { stickersToQuizState } from '../lib/stickerSync'
import { calculateCompatibility } from '../services/compatibility'

/**
 * Loads live student profiles, connections, and unlocked contacts from Supabase.
 * Never returns demo/mock profiles.
 */
export function useLiveStudents({ showToast } = {}) {
  const { user, profile: myDbProfile, profileLoading } = useAuth()
  const userId = user?.id || null

  const [candidates, setCandidates] = useState([])
  const [connections, setConnections] = useState([])
  const [contactsByUser, setContactsByUser] = useState({})
  const [loading, setLoading] = useState(Boolean(userId))
  const [error, setError] = useState('')
  const [connectionsNotice, setConnectionsNotice] = useState('')
  const [sendingTo, setSendingTo] = useState(null)

  const reload = useCallback(async () => {
    if (!userId) {
      setCandidates([])
      setConnections([])
      setContactsByUser({})
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    setConnectionsNotice('')

    const profilesRes = await fetchOtherProfiles(userId)
    if (profilesRes.error) {
      setError(getFriendlyConnectionError(profilesRes.error))
      setLoading(false)
      return
    }
    setCandidates(profilesRes.data || [])

    const connRes = await fetchMyConnections(userId)
    if (connRes.error) {
      setConnectionsNotice(getFriendlyConnectionError(connRes.error))
      setConnections([])
      setContactsByUser({})
      setLoading(false)
      return
    }

    const connList = connRes.data || []
    setConnections(connList)

    const acceptedPeerIds = connList
      .filter((c) => c.status === 'accepted')
      .map((c) => (c.requester === userId ? c.receiver : c.requester))

    if (acceptedPeerIds.length > 0) {
      const contactsRes = await fetchContactsForUsers(acceptedPeerIds)
      if (!contactsRes.error && contactsRes.data) {
        const map = {}
        for (const row of contactsRes.data) {
          map[row.user_id] = row.phone
        }
        setContactsByUser(map)
      }
    } else {
      setContactsByUser({})
    }

    setLoading(false)
  }, [userId])

  useEffect(() => {
    let active = true
    ;(async () => {
      if (active) await reload()
    })()
    return () => { active = false }
  }, [reload])

  const myDetails = useMemo(() => getDetails(user), [user])
  const myQuiz = useMemo(() => stickersToQuizState(myDbProfile?.stickers), [myDbProfile?.stickers])

  const viewerProfile = useMemo(() => ({
    id: userId || 'guest',
    name: myDbProfile?.display_name || myDetails.name || 'You',
    gender: myDbProfile?.gender || myDetails.gender || '',
    languages: myDbProfile?.languages || myDetails.languages || [],
    lifestyle: myQuiz.lifestyle,
    importance: myQuiz.importance,
    budgetMin: myDetails.budgetMin,
    budgetMax: myDetails.budgetMax,
    locality: myDetails.locality,
    moveInDate: myDetails.moveInDate,
    roomType: myDetails.roomType,
    isMinor: Number.isInteger(myDetails.age) && myDetails.age < 18,
  }), [userId, myDbProfile, myDetails, myQuiz])

  const studentItems = useMemo(() => {
    return candidates
      .map((row) => {
        const profile = toPublicStudentProfile(row)
        const compatibility = calculateCompatibility(viewerProfile, profile)
        return { profile, compatibility }
      })
      .filter((item) => item.profile && item.compatibility)
  }, [candidates, viewerProfile])

  const getConnectionWith = useCallback(
    (otherId) =>
      connections.find(
        (c) =>
          (c.requester === userId && c.receiver === otherId) ||
          (c.receiver === userId && c.requester === otherId)
      ) || null,
    [connections, userId]
  )

  const handleConnect = useCallback(async (receiverId, name) => {
    if (!userId) return
    setSendingTo(receiverId)
    const { data, error: reqError } = await sendConnectionRequest({
      requesterId: userId,
      receiverId,
    })
    setSendingTo(null)

    if (reqError) {
      showToast?.(getFriendlyConnectionError(reqError), 'warning')
      return
    }
    setConnections((prev) => [data, ...prev])
    showToast?.(`Connect request sent to ${name}!`, 'success')
  }, [userId, showToast])

  return {
    userId,
    myDetails,
    myQuiz,
    viewerProfile,
    candidates,
    studentItems,
    connections,
    contactsByUser,
    loading: loading || profileLoading,
    error,
    connectionsNotice,
    sendingTo,
    reload,
    getConnectionWith,
    handleConnect,
  }
}
