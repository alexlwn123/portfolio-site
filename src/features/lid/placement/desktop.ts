import { PILE_IDS, type PileId } from '../stickers'
import { ARTBOARDS } from './artboards'
import { parseLayout, type Placement } from './schema'

/*
 * The pile on a tablet, hand-set on the 728-wide artboard: x, y and width in
 * design units, tilt in degrees, and the layer each sticker sits on. It is
 * the laptop's groups in two columns, from x=30 and from x=360. The right one
 * starts lower, under the place the badge's ribbons land, and what does not
 * fit beside the rest goes under it: what he has organized under what he
 * invented, and what he teaches under what he has built.
 */
const placements: Record<PileId, Placement> = {
  'pile-title': { x: 30, y: 50, r: -2.5, z: 5 },
  'pile-kicker': { x: 36, y: 208, w: 300, r: -1.5, z: 2 },
  cv: { x: 30, y: 266, w: 226, r: -1.5, z: 5 },
  sound: { x: 276, y: 273, w: 46, r: 6, z: 8 },

  'group-work': { x: 34, y: 351, r: -2, z: 2 },
  'job-finite-computer': { x: 30, y: 392, r: -1.5, z: 5 },
  'job-fedi': { x: 245, y: 387, r: 2, z: 5 },
  'job-zion': { x: 32, y: 473, r: 1.5, z: 5 },
  'job-blockspaces': { x: 149, y: 468, r: -1.5, z: 5 },
  'job-ncr': { x: 30, y: 549, r: 1, z: 5 },

  'group-patents': { x: 34, y: 630, r: -2, z: 2 },
  patents: { x: 30, y: 666, w: 190, r: -1.5, z: 5 },
  tilt: { x: 250, y: 668, w: 58, r: -6, z: 8 },

  'group-wins': { x: 364, y: 212, r: -2, z: 2 },
  'wins-count': { x: 360, y: 242, w: 204, r: -6, z: 5 },
  'ncr-win': { x: 572, y: 286, w: 126, r: 6, z: 5 },
  'latest-win': { x: 360, y: 458, w: 338, r: -1.5, z: 5 },

  'group-projects': { x: 364, y: 584, r: -2, z: 2 },
  'last-pay-wins': { x: 360, y: 622, w: 168, r: -5, z: 5 },
  'clawthing-store': { x: 537, y: 622, w: 162, r: 3, z: 5 },
  'pleb-fm': { x: 360, y: 806, w: 224, r: -1.5, z: 5 },
  'arion-parking': { x: 596, y: 770, w: 103, r: 4, z: 5 },

  'group-organized': { x: 34, y: 772, r: -2, z: 2 },
  'organized-count': { x: 30, y: 808, w: 176, r: -6, z: 5 },
  'bitcoin-plus-plus': { x: 215, y: 833, w: 121, r: 4, z: 5 },
  'city-florianopolis': { x: 30, y: 1000, r: -1, z: 5 },
  'city-nairobi': { x: 152, y: 1000, r: 1, z: 5 },
  'city-taipei': { x: 234, y: 999, r: -1, z: 5 },
  'city-riga': { x: 30, y: 1035, r: 1, z: 5 },
  'city-istanbul': { x: 93, y: 1035, r: -1, z: 5 },
  'city-toronto': { x: 182, y: 1034, r: 1, z: 5 },
  'city-austin': { x: 30, y: 1070, r: -1, z: 5 },
  'city-berlin': { x: 106, y: 1070, r: 1, z: 5 },

  'group-talks': { x: 364, y: 924, r: -2, z: 2 },
  workshop: { x: 360, y: 960, w: 338, r: -1.5, z: 5 },
  elsewhere: { x: 360, y: 1096, w: 338, r: 1, z: 5 },
}

export const desktop = parseLayout('desktop', PILE_IDS, ARTBOARDS.desktop, placements)
