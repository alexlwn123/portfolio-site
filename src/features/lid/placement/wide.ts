import { PILE_IDS, type PileId } from '../stickers'
import { ARTBOARDS } from './artboards'
import { parseLayout, type Placement } from './schema'

/*
 * The pile on a laptop, hand-set on the 1100-wide artboard: x, y and width in
 * design units, tilt in degrees, and the layer each sticker sits on.
 *
 * It is three columns, and each reads down. On the left, who he is on paper:
 * the heading, the plain CV, where he has worked and what he invented. In the
 * middle, what he has won and what he has built. On the right, what he has
 * organized and what he teaches, with the links under them. A group is tight
 * inside and stands clear of the next: the stickers of a group are 8 to 12
 * units apart, and the groups 30 or more. One sticker leads each group, and
 * the rest are set under it on the same left edge. Nothing is tilted more
 * than a degree or two but the round ones.
 *
 * On a wider screen a column moves as one piece (see spread.ts), so what is
 * set together here stays together at any width.
 */

/** From x=32, the pile's own left edge. */
const left = {
  'pile-title': { x: 32, y: 50, r: -2.5, z: 5 },
  'pile-kicker': { x: 38, y: 206, w: 296, r: -1.5, z: 2 },
  cv: { x: 32, y: 262, w: 226, r: -1.5, z: 5 },
  sound: { x: 278, y: 269, w: 46, r: 6, z: 8 },

  'group-work': { x: 36, y: 345, r: -2, z: 2 },
  'job-finite-computer': { x: 32, y: 386, r: -1.5, z: 5 },
  'job-fedi': { x: 247, y: 381, r: 2, z: 5 },
  'job-zion': { x: 34, y: 467, r: 1.5, z: 5 },
  'job-blockspaces': { x: 151, y: 462, r: -1.5, z: 5 },
  'job-ncr': { x: 32, y: 543, r: 1, z: 5 },

  'group-patents': { x: 36, y: 624, r: -2, z: 2 },
  patents: { x: 32, y: 660, w: 190, r: -1.5, z: 5 },
  tilt: { x: 248, y: 662, w: 58, r: -6, z: 8 },
} satisfies Partial<Record<PileId, Placement>>

/** From x=364 to x=704, about the middle of the board. */
const middle = {
  'group-wins': { x: 368, y: 42, r: -2, z: 2 },
  'wins-count': { x: 364, y: 72, w: 204, r: -6, z: 5 },
  'ncr-win': { x: 576, y: 116, w: 126, r: 6, z: 5 },
  'latest-win': { x: 364, y: 288, w: 338, r: -1.5, z: 5 },

  'group-projects': { x: 368, y: 414, r: -2, z: 2 },
  'last-pay-wins': { x: 364, y: 452, w: 168, r: -5, z: 5 },
  'clawthing-store': { x: 542, y: 452, w: 162, r: 3, z: 5 },
  'pleb-fm': { x: 364, y: 636, w: 224, r: -1.5, z: 5 },
  'arion-parking': { x: 600, y: 600, w: 104, r: 4, z: 5 },
} satisfies Partial<Record<PileId, Placement>>

/** From x=736 to x=1068, the pile's own right edge. */
const right = {
  'group-organized': { x: 740, y: 146, r: -2, z: 2 },
  'organized-count': { x: 736, y: 180, w: 200, r: -6, z: 5 },
  'bitcoin-plus-plus': { x: 942, y: 214, w: 126, r: 4, z: 5 },
  'city-florianopolis': { x: 736, y: 394, r: -1, z: 5 },
  'city-nairobi': { x: 858, y: 394, r: 1, z: 5 },
  'city-taipei': { x: 940, y: 393, r: -1, z: 5 },
  'city-riga': { x: 1011, y: 394, r: 1, z: 5 },
  'city-istanbul': { x: 736, y: 429, r: 1, z: 5 },
  'city-toronto': { x: 826, y: 429, r: -1, z: 5 },
  'city-austin': { x: 913, y: 428, r: 1, z: 5 },
  'city-berlin': { x: 990, y: 429, r: -1, z: 5 },

  'group-talks': { x: 740, y: 486, r: -2, z: 2 },
  workshop: { x: 736, y: 524, w: 332, r: -1.5, z: 5 },
  elsewhere: { x: 736, y: 666, w: 332, r: 1, z: 5 },
} satisfies Partial<Record<PileId, Placement>>

/** Which stickers stand in each of the three columns. */
export const WIDE_COLUMNS = Object.freeze({
  left: Object.freeze(Object.keys(left)),
  middle: Object.freeze(Object.keys(middle)),
  right: Object.freeze(Object.keys(right)),
})

const placements: Record<PileId, Placement> = { ...left, ...middle, ...right }

export const wide = parseLayout('wide', PILE_IDS, ARTBOARDS.wide, placements)
