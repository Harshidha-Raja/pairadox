import livingImg from './living.jpg'
import studioImg from './studio.jpg'
import tripleImg from './triple.jpg'
import twinImg from './twin.jpg'

export const ROOM_PHOTOS = {
  living: livingImg,
  studio: studioImg,
  triple: tripleImg,
  twin: twinImg,
}

export function resolveRoomPhoto(slotOrUrl) {
  if (!slotOrUrl) return twinImg
  if (ROOM_PHOTOS[slotOrUrl]) return ROOM_PHOTOS[slotOrUrl]
  return slotOrUrl
}
