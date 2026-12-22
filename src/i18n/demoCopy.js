import { INITIAL_PROFILES } from '../data/mockProfiles'
import { INITIAL_ROOMS } from '../data/mockRooms'

// Only translate original sample content. Preserve every edit in its author's language.
const bios = new Map(INITIAL_PROFILES.map(p => [p.id, p.bio]))
const descriptions = new Map(INITIAL_ROOMS.map(r => [r.id, r.description]))

export function profileBio(profile, tr) {
  return bios.get(profile.id) === profile.bio ? tr(profile.bio) : profile.bio
}

export function roomDescription(room, tr) {
  return descriptions.get(room.id) === room.description ? tr(room.description) : room.description
}
