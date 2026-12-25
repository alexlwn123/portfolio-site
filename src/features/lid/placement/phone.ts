import { PILE_IDS, type PileId } from '../stickers'
import { ARTBOARDS } from './artboards'
import { parsePhoneLayout, type PhonePlacement } from './schema'

/*
 * The pile on a phone, on the 390-wide artboard, from x=16 to x=374. The
 * laptop's groups stand one under the next, in the order the page reads, and
 * the round stickers go two abreast. No label falls under 11px on a 360px
 * screen (see design/mockups/DEVIATIONS.md).
 */
const placements: Record<PileId, PhonePlacement> = {
  'pile-title': { x: 16, y: 44, r: -2.5, z: 5 },
  'pile-kicker': { x: 22, y: 200, w: 340, r: -1.5, z: 2 },
  cv: { x: 16, y: 262, w: 218, r: -1.5, z: 5 },
  sound: { x: 258, y: 271, w: 46, r: 6, z: 8 },
  tilt: { x: 316, y: 267, w: 54, r: -6, z: 8 },

  'group-work': { x: 20, y: 354, r: -2, z: 2 },
  'job-finite-computer': { x: 16, y: 394, r: -1.5, z: 5 },
  'job-fedi': { x: 138, y: 398, r: 2, z: 5 },
  'job-zion': { x: 250, y: 405, r: -1.5, z: 5 },
  'job-blockspaces': { x: 16, y: 492, r: 1.5, z: 5 },
  'job-ncr': { x: 158, y: 488, r: -1.5, z: 5 },

  'group-patents': { x: 20, y: 598, r: -2, z: 2 },
  patents: { x: 16, y: 636, w: 262, r: -1, z: 5 },

  'group-wins': { x: 20, y: 718, r: -2, z: 2 },
  'wins-count': { x: 16, y: 754, w: 206, r: -6, z: 5 },
  'ncr-win': { x: 232, y: 796, w: 140, r: 6, z: 5 },
  'latest-win': { x: 16, y: 974, w: 356, r: -1.5, z: 5 },

  'group-projects': { x: 20, y: 1100, r: -2, z: 2 },
  'last-pay-wins': { x: 16, y: 1140, w: 178, r: -5, z: 5 },
  'clawthing-store': { x: 196, y: 1144, w: 178, r: 3, z: 5 },
  'pleb-fm': { x: 16, y: 1330, w: 234, r: -1.5, z: 5 },
  'arion-parking': { x: 260, y: 1304, w: 112, r: 4, z: 5 },

  'group-organized': { x: 20, y: 1470, r: -2, z: 2 },
  'organized-count': { x: 16, y: 1510, w: 206, r: -6, z: 5 },
  'bitcoin-plus-plus': { x: 234, y: 1546, w: 138, r: 4, z: 5 },
  'city-florianopolis': { x: 16, y: 1732, r: -1, z: 5 },
  'city-nairobi': { x: 144, y: 1732, r: 1, z: 5 },
  'city-taipei': { x: 231, y: 1731, r: -1, z: 5 },
  'city-riga': { x: 307, y: 1732, r: 1, z: 5 },
  'city-istanbul': { x: 16, y: 1770, r: 1, z: 5 },
  'city-toronto': { x: 112, y: 1770, r: -1, z: 5 },
  'city-austin': { x: 204, y: 1769, r: 1, z: 5 },
  'city-berlin': { x: 286, y: 1770, r: -1, z: 5 },

  'group-talks': { x: 20, y: 1836, r: -2, z: 2 },
  workshop: { x: 16, y: 1874, w: 356, r: -1.5, z: 5 },
  elsewhere: { x: 16, y: 2006, w: 356, r: 1, z: 5 },
}

export const phone = parsePhoneLayout('phone', PILE_IDS, ARTBOARDS.phone, placements)
