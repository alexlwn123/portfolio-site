import { describe, expect, it } from 'vitest'

import { PILE_IDS, type PileId } from '../stickers'
import {
  ARTBOARDS,
  columnWidth,
  COVERS,
  LANDINGS,
  PILE_CAP_PX,
  PILE_MARGINS,
  PILE_WIDEST_PX,
  UNITS_PER_EM,
} from './artboards'
import { leftAt, type SpreadColumn, spreadPlan, wideSpread } from './spread'
import { wide } from './wide'

/** The wide board as it was drawn: 1100 units across. */
const DRAWN = ARTBOARDS.wide.width
/** The most units the board is ever given, however wide the screen. */
const WIDEST = (PILE_WIDEST_PX / PILE_CAP_PX) * UNITS_PER_EM
const EVERY_WIDTH = [DRAWN, 1130, 1160, 1200, WIDEST]
/** The widest lane of bare lid the board may open between two columns, in units. */
const WIDEST_LANE = 100

const inColumn = (column: SpreadColumn): readonly PileId[] =>
  PILE_IDS.filter((id) => wideSpread.columns[id] === column)
const lefts = (across: number, ids: readonly PileId[] = PILE_IDS): readonly number[] =>
  ids.map((id) => leftAt(wideSpread, id, wide[id].x, across))

describe('wideSpread', () => {
  it('puts every sticker of the pile in one of three columns', () => {
    expect(Object.keys(wideSpread.columns).toSorted()).toEqual([...PILE_IDS].toSorted())
    expect(wideSpread.width).toBe(DRAWN)
  })

  it('keeps a group whole: its word and all its stickers are in one column', () => {
    expect(inColumn('left')).toEqual([
      'pile-title',
      'pile-kicker',
      'cv',
      'group-work',
      'job-finite-computer',
      'job-fedi',
      'job-zion',
      'job-blockspaces',
      'job-ncr',
      'group-patents',
      'patents',
      'tilt',
      'sound',
    ])
    expect(inColumn('middle')).toEqual([
      'group-wins',
      'wins-count',
      'ncr-win',
      'latest-win',
      'group-projects',
      'last-pay-wins',
      'clawthing-store',
      'pleb-fm',
      'arion-parking',
    ])
    expect(inColumn('right')).toEqual([
      'group-organized',
      'organized-count',
      'bitcoin-plus-plus',
      'city-florianopolis',
      'city-nairobi',
      'city-taipei',
      'city-riga',
      'city-istanbul',
      'city-toronto',
      'city-austin',
      'city-berlin',
      'group-talks',
      'workshop',
      'elsewhere',
    ])
  })

  it('puts everything where it was drawn, at the width it was drawn for', () => {
    expect(lefts(DRAWN)).toEqual(PILE_IDS.map((id) => wide[id].x))
  })

  it.each(['left', 'middle', 'right'] as const)(
    'moves the %s column as one: what is drawn together stays together at any width',
    (column) => {
      const ids = inColumn(column)
      const [first = 0] = lefts(DRAWN, ids)
      const apart = lefts(DRAWN, ids).map((left) => left - first)

      for (const across of EVERY_WIDTH) {
        const [start = 0] = lefts(across, ids)
        for (const [index, left] of lefts(across, ids).entries()) {
          expect(left - start, ids[index]).toBeCloseTo(apart[index] ?? 0)
        }
      }
    },
  )

  it('holds the outer columns to the margins, and shares what the screen adds between the two gaps', () => {
    const start = (across: number, column: SpreadColumn): number =>
      Math.min(...lefts(across, inColumn(column)))
    const gained = (across: number, one: SpreadColumn, other: SpreadColumn): number =>
      start(across, other) - start(across, one) - (start(DRAWN, other) - start(DRAWN, one))

    for (const across of EVERY_WIDTH) {
      expect(start(across, 'left')).toBe(PILE_MARGINS.wide)
      expect(gained(across, 'left', 'middle')).toBeCloseTo((across - DRAWN) / 2)
      expect(gained(across, 'middle', 'right')).toBeCloseTo((across - DRAWN) / 2)
      expect(across - start(across, 'right')).toBeCloseTo(DRAWN - start(DRAWN, 'right'))
    }
  })
})

describe('the lanes between the columns', () => {
  it('stay narrower than would part the board into three, on any screen', () => {
    for (const across of EVERY_WIDTH) {
      const [middle, right] = (['middle', 'right'] as const).map((column) => inColumn(column))
      const foil = leftAt(wideSpread, 'latest-win', wide['latest-win'].x, across)
      const lane = Math.min(...lefts(across, right)) - (foil + (wide['latest-win'].w ?? 0))

      expect(middle).toContain('latest-win')
      expect(lane).toBeGreaterThan(0)
      expect(lane).toBeLessThanOrEqual(WIDEST_LANE)
    }
  })
})

describe('the place the ribbons land', () => {
  /** No sticker that starts above the landing's foot draws wider than this, in units. */
  const WIDEST_ABOVE = 340
  /** Laptops and desktops. The ribbons are the cover's, so they are measured in its unit. */
  const SCREENS_PX = [1100, 1280, 1440, 1584, 1728, PILE_WIDEST_PX]
  const landing = LANDINGS.wide

  it.each(SCREENS_PX)('is reached by nothing that starts above its foot, at %dpx', (screen) => {
    const unitOf = (capPx: number): number => Math.min(screen / DRAWN, capPx / UNITS_PER_EM)
    const [cover, pile] = [unitOf(COVERS.wide.capPx), unitOf(PILE_CAP_PX)]
    const landingLeft = screen / 2 + (columnWidth('wide') / 2 - landing.width) * cover
    const above = PILE_IDS.filter((id) => wide[id].y * pile < landing.height * cover)

    expect(above.length).toBeGreaterThan(0)
    for (const id of above) {
      const left = leftAt(wideSpread, id, wide[id].x, screen / pile)
      expect((left + (wide[id].w ?? WIDEST_ABOVE)) * pile, id).toBeLessThanOrEqual(landingLeft)
    }
  })
})

describe('spreadPlan', () => {
  const plan = spreadPlan(1000, { left: ['a'], middle: ['b'], right: ['c'] })

  it('measures each column from its own line of the board: an edge, or the middle', () => {
    expect(leftAt(plan, 'a', 40, 1400)).toBe(40)
    expect(leftAt(plan, 'b', 460, 1400)).toBe(660)
    expect(leftAt(plan, 'c', 700, 1400)).toBe(1100)
  })

  it('is frozen, like the placements it is made from', () => {
    expect(Object.isFrozen(plan)).toBe(true)
    expect(Object.isFrozen(plan.columns)).toBe(true)
  })

  it('throws when asked where a sticker it never planned is', () => {
    expect(() => leftAt(plan, 'missing', 0, 1100)).toThrow(/missing/)
  })
})
