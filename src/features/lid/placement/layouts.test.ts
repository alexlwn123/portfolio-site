import { describe, expect, it } from 'vitest'

import { content, stats } from '../../../content'
import { flattenStickers, linksOf } from '../stickerSpecs'
import {
  CONTROL_IDS,
  COVER_IDS,
  EMPLOYER_IDS,
  lidStickers,
  PILE_IDS,
  type PileId,
  STICKER_IDS,
} from '../stickers'
import {
  ARTBOARDS,
  BLEED,
  COLUMNS,
  columnWidth,
  COVERS,
  FRAME,
  LANDINGS,
  MAX_ARTBOARD_WIDTH_PX,
  NARROW_PHONE_PX,
  PHONE_MAX_WIDTH_PX,
  PILE_CAP_PX,
  PILE_MARGINS,
  PILE_WIDEST_PX,
  UNITS_PER_EM,
  WIDE_MIN_WIDTH_PX,
} from './artboards'
import { covers } from './cover'
import { desktop } from './desktop'
import { lidPlacementCss } from './index'
import { phone } from './phone'
import { HIDDEN, type Placement } from './schema'
import { wide } from './wide'

const stickers = flattenStickers(lidStickers(content, stats))
const LAYOUTS = [
  ['wide', wide, ARTBOARDS.wide],
  ['desktop', desktop, ARTBOARDS.desktop],
  ['phone', phone, ARTBOARDS.phone],
] as const
const COVER_NAMES = ['wide', 'landscape', 'portrait', 'phone'] as const

/** The strap and the badge are drawn in a box this wide, hung from its middle. */
const HANG_WIDTH = 260
/** The card is this much narrower than its box on each side. */
const CARD_INSET = 12
/** The pile's groups, each under its word, as the page reads them. */
const GROUPS = groupsOf(PILE_IDS.slice(0, PILE_IDS.indexOf('elsewhere')))
/** How far a sticker's tilt is allowed for at the margins, in units. */
const TILT_ALLOWANCE = 2
/** How steeply a sticker may be stuck on: a big round one, and anything else. */
const STEEPEST = 6
/** No sticker that sizes itself is wider than this, in units. */
const WIDEST_SELF_SIZED = 380

/** Splits the pile's ids where each group's word stands. */
function groupsOf(ids: readonly PileId[]): readonly (readonly [PileId, ...PileId[]])[] {
  const starts = ids.flatMap((id, index) => (id.startsWith('group-') ? [index] : []))

  return starts.map((start, index) => {
    const [label, ...members] = ids.slice(start, starts[index + 1])
    if (label === undefined) {
      throw new Error('Expected a group to start with its word')
    }
    return [label, ...members] as const
  })
}

function placed(layout: Readonly<Record<string, Placement | typeof HIDDEN>>) {
  return Object.entries(layout).flatMap(([id, placement]) =>
    placement === HIDDEN ? [] : [{ id, ...placement }],
  )
}

function at(placement: Placement | typeof HIDDEN): Placement {
  if (placement === HIDDEN) {
    throw new Error('Expected a placed sticker')
  }
  return placement
}

describe('the lid’s artboards', () => {
  it('has three for the pile: wide for a laptop, the mockup’s for a tablet, and one for a phone', () => {
    expect(Object.keys(ARTBOARDS)).toEqual(['wide', 'desktop', 'phone'])
    expect(ARTBOARDS.wide.width).toBe(1100)
    expect(ARTBOARDS.desktop.width).toBe(728)
    expect(ARTBOARDS.phone.width).toBe(390)
  })

  it('changes arrangement at the two widths the sections change at, and stops growing where they do', () => {
    expect(PHONE_MAX_WIDTH_PX).toBe(560)
    expect(WIDE_MIN_WIDTH_PX).toBe(1100)
    expect(MAX_ARTBOARD_WIDTH_PX).toBe(1440)
    expect(FRAME).toMatchObject({
      phoneMaxWidthPx: 560,
      wideMinWidthPx: 1100,
      maxArtboardWidthPx: 1440,
      wide: ARTBOARDS.wide,
      desktop: ARTBOARDS.desktop,
      phone: ARTBOARDS.phone,
      covers: COVERS,
    })
  })

  it('sets everything in the sections’ column: 1000 units of 1100, with gutters of 30 and 16 below that', () => {
    expect(COLUMNS).toEqual({
      wide: { gutter: 50 },
      desktop: { gutter: 30 },
      phone: { gutter: 16 },
    })
    expect(columnWidth('wide')).toBe(1000)
    expect(columnWidth('desktop')).toBe(668)
    expect(columnWidth('phone')).toBe(358)
    expect(FRAME.gutters).toEqual({ wide: 50, desktop: 30, phone: 16 })
  })

  it('sets the pile nearer the screen’s edges than the sections on a laptop, as a bulletin board fills its wall', () => {
    expect(PILE_MARGINS.wide).toBeLessThan(COLUMNS.wide.gutter)
    expect(PILE_MARGINS.desktop).toBe(COLUMNS.desktop.gutter)
    expect(PILE_MARGINS.phone).toBe(COLUMNS.phone.gutter)
  })

  it('grows the pile a fifth past the page’s own unit, then only spreads it, and stops at a large desktop', () => {
    const boardEms = ARTBOARDS.wide.width / UNITS_PER_EM

    expect(PILE_CAP_PX * boardEms).toBeCloseTo(1728)
    expect(PILE_WIDEST_PX).toBe(1920)
    expect(FRAME).toMatchObject({ pileCapPx: PILE_CAP_PX, pileWidestPx: PILE_WIDEST_PX })
  })

  it('draws the wide artboard one unit to the pixel where it takes over', () => {
    expect(WIDE_MIN_WIDTH_PX).toBe(ARTBOARDS.wide.width)
  })

  it('makes the wide pile landscape, and the other two portrait', () => {
    expect(ARTBOARDS.wide.height).toBeLessThan(ARTBOARDS.wide.width)
    expect(ARTBOARDS.desktop.height).toBeGreaterThan(ARTBOARDS.desktop.width)
    expect(ARTBOARDS.phone.height).toBeGreaterThan(ARTBOARDS.phone.width)
  })
})

describe('the cover’s compositions', () => {
  it('has four: a laptop’s, a tablet’s on its side and upright, and a phone’s', () => {
    expect(Object.keys(COVERS)).toEqual(['wide', 'landscape', 'portrait', 'phone'])
    expect(Object.keys(covers)).toEqual(Object.keys(COVERS))
    expect(COVERS.wide.board).toBe('wide')
    expect(COVERS.landscape.board).toBe('desktop')
    expect(COVERS.portrait.board).toBe('desktop')
    expect(COVERS.phone.board).toBe('phone')
  })

  it('holds the name, the hello tag, the badge on its lanyard and the two ways on, and nothing else', () => {
    expect(COVER_IDS).toEqual(['name', 'lanyard', 'badge', 'hello', 'contact', 'cue'])
    for (const name of COVER_NAMES) {
      expect(Object.keys(covers[name]).toSorted(), name).toEqual([...COVER_IDS].toSorted())
    }
  })

  it('is drawn for a 16:9 laptop, a 4:3 tablet and a 360 by 640 phone at full size', () => {
    const shape = (name: (typeof COVER_NAMES)[number]): number =>
      ARTBOARDS[COVERS[name].board].width / COVERS[name].height

    expect(shape('wide')).toBeCloseTo(16 / 9, 1)
    expect(shape('landscape')).toBeCloseTo(4 / 3, 2)
    expect(shape('portrait')).toBeLessThan(0.9)
    expect(COVERS.phone.height).toBe(Math.floor((640 * ARTBOARDS.phone.width) / NARROW_PHONE_PX))
  })

  it('never shrinks its type below what the narrowest phone and the narrowest laptop show', () => {
    expect(COVERS.wide.floorPx).toBe(WIDE_MIN_WIDTH_PX / (ARTBOARDS.wide.width / UNITS_PER_EM))
    expect(COVERS.phone.floorPx).toBeCloseTo(
      NARROW_PHONE_PX / (ARTBOARDS.phone.width / UNITS_PER_EM),
    )
  })

  it('lets the laptop’s unit grow a tenth past the page’s own, and no further', () => {
    const pageUnit = MAX_ARTBOARD_WIDTH_PX / (ARTBOARDS.wide.width / UNITS_PER_EM)

    expect(COVERS.wide.capPx / pageUnit).toBeCloseTo(1.1)
    expect(COVERS.landscape).not.toHaveProperty('capPx')
  })

  it.each(COVER_NAMES)('starts the name on the column’s left edge: %s', (name) => {
    const { from, x } = covers[name].name

    expect(from).toBe('left')
    expect(Math.abs(x)).toBeLessThanOrEqual(8)
  })

  it('makes the name the hero on a laptop: 55 to 60 percent of the column', () => {
    const share = (covers.wide.name.w ?? 0) / columnWidth('wide')

    expect(share).toBeGreaterThanOrEqual(0.55)
    expect(share).toBeLessThanOrEqual(0.6)
  })

  it.each(['portrait', 'phone'] as const)(
    'runs the name across the column on an upright screen: %s',
    (name) => {
      const share = (covers[name].name.w ?? 0) / columnWidth(COVERS[name].board)

      expect(share).toBeGreaterThan(0.9)
    },
  )

  it.each(COVER_NAMES)(
    'hangs the lanyard and the badge from one point at the top, with the card’s edge on the column’s right: %s',
    (name) => {
      const { from, against, x, y, w } = covers[name].badge

      expect(covers[name].lanyard).toMatchObject({ from, against, x, y, w })
      expect([from, against]).toEqual(['right', 'top'])
      expect(w).toBe(HANG_WIDTH)
      expect(x).toBe(-CARD_INSET)
    },
  )

  it.each(COVER_NAMES)('keeps the badge on top and the strap beneath the name: %s', (name) => {
    const layers = Object.values(covers[name]).map(({ z }) => z)

    expect(covers[name].badge.z).toBe(Math.max(...layers))
    expect(covers[name].lanyard.z).toBeLessThan(covers[name].name.z)
  })

  it.each(['wide', 'landscape'] as const)(
    'sets the name and the hello tag about the middle of the screen, the hello under the name: %s',
    (name) => {
      const { name: lettering, hello } = covers[name]

      expect(lettering.against).toBe('middle')
      expect(hello.against).toBe('middle')
      expect(lettering.y).toBeLessThan(0)
      expect(hello.y).toBeGreaterThan(0)
    },
  )

  it.each(COVER_NAMES)('writes the cue at the foot of the screen, on the bare lid: %s', (name) => {
    expect(covers[name].cue.against).toBe('bottom')
    expect(covers[name].cue.z).toBeLessThan(covers[name].hello.z)
  })

  it.each(COVER_NAMES)(
    'writes the way to the contact section under the hello tag, on the bare lid, and moves with it: %s',
    (name) => {
      const { contact, hello } = covers[name]

      expect(contact.from).toBe(hello.from)
      expect(contact.against).toBe(hello.against)
      expect(contact.y).toBeGreaterThan(hello.y)
      expect(contact.z).toBeLessThan(hello.z)
    },
  )
})

describe('the pile’s placements', () => {
  it.each(LAYOUTS)('every sticker of the pile is placed on every layout: %s', (_, layout) => {
    expect(Object.keys(layout).toSorted()).toEqual([...PILE_IDS].toSorted())
  })

  it('link stickers are never hidden', () => {
    const links = stickers.filter(
      (spec) => linksOf(spec).length > 0 && PILE_IDS.some((id) => id === spec.id),
    )

    expect(links.length).toBeGreaterThan(0)
    for (const { id } of links) {
      expect(phone[id as keyof typeof phone], id).not.toBe(HIDDEN)
    }
  })

  it.each(LAYOUTS)('hides nothing: %s', (_, layout) => {
    expect(placed(layout)).toHaveLength(PILE_IDS.length)
  })

  it.each(LAYOUTS)('placements stay inside the artboard: %s', (_, layout, artboard) => {
    for (const { id, x, y, w = 0 } of placed(layout)) {
      expect(x, id).toBeGreaterThanOrEqual(-BLEED)
      expect(x + w, id).toBeLessThanOrEqual(artboard.width + BLEED)
      expect(y, id).toBeGreaterThanOrEqual(-BLEED)
      expect(y, id).toBeLessThanOrEqual(artboard.height)
    }
  })

  it.each(LAYOUTS)(
    'puts the heading on the pile’s left edge, above all else: %s',
    (name, layout) => {
      const title = at(layout['pile-title'])
      const others = placed(layout).filter(({ id }) => id !== 'pile-title')

      expect(title.x).toBe(PILE_MARGINS[name])
      expect(at(layout['pile-kicker']).y).toBeGreaterThan(title.y)
      expect(Math.min(...others.map(({ y }) => y))).toBeGreaterThanOrEqual(title.y - BLEED)
    },
  )

  it.each(LAYOUTS)('writes each group’s word over its top left corner: %s', (_, layout) => {
    expect(GROUPS).toHaveLength(6)
    for (const [label, ...members] of GROUPS) {
      const word = at(layout[label])
      const group = members.map((id) => at(layout[id]))

      expect(word.y, label).toBeLessThan(Math.min(...group.map(({ y }) => y)))
      // A little in from the edge the group is set on.
      expect(word.x - Math.min(...group.map(({ x }) => x)), label).toBe(4)
    }
  })

  it.each(LAYOUTS)('reads down each column in the order the page reads: %s', (_, layout) => {
    const words = GROUPS.map(([label]) => at(layout[label]))
    const columns = [...new Set(words.map(({ x }) => x))]

    for (const column of columns) {
      const down = words.filter(({ x }) => x === column).map(({ y }) => y)
      expect(down).toEqual(down.toSorted((one, other) => one - other))
    }
  })

  it.each(LAYOUTS)('ends with the links, under everything there is to read: %s', (_, layout) => {
    const rest = placed(layout).filter(({ id }) => id !== 'elsewhere')

    expect(at(layout.elsewhere).y).toBeGreaterThan(Math.max(...rest.map(({ y }) => y)))
  })

  it.each(LAYOUTS)('hangs nothing over the edges: %s', (name, layout, artboard) => {
    const margin = PILE_MARGINS[name]

    for (const { id, x, w = 0 } of placed(layout)) {
      expect(x, id).toBeGreaterThanOrEqual(margin)
      expect(x + w, id).toBeLessThanOrEqual(artboard.width - margin + TILT_ALLOWANCE)
    }
  })

  it.each(LAYOUTS)('sticks things on by hand, and none of them crooked: %s', (_, layout) => {
    for (const { id, r } of placed(layout)) {
      expect(r, id).not.toBe(0)
      expect(Math.abs(r), id).toBeLessThanOrEqual(STEEPEST)
    }
  })

  it.each(LAYOUTS)('sets the eight cities in rows, as one list: %s', (_, layout) => {
    const cities = placed(layout).filter(({ id }) => id.startsWith('city-'))
    // Two on one row are within a unit of each other: stuck on by hand, and level all the same.
    const down = cities.map(({ y }) => y)
    const rows = down.filter((y, index) => index === 0 || y - (down[index - 1] ?? 0) > 1)

    expect(cities).toHaveLength(8)
    expect(rows.length).toBeLessThanOrEqual(3)
  })

  it.each(['wide', 'desktop'] as const)(
    'keeps the corner under the badge bare, for the ribbons to land on: %s',
    (name) => {
      const layout = name === 'wide' ? wide : desktop
      const landing = LANDINGS[name]
      const left = ARTBOARDS[name].width - COLUMNS[name].gutter - landing.width
      const high = placed(layout).filter(({ y }) => y < landing.height)

      expect(high.length).toBeGreaterThan(0)
      for (const { id, x, w = WIDEST_SELF_SIZED } of high) {
        // A sticker that sizes itself is never wider than the heading, the widest of them.
        const right = id === 'pile-title' ? x + WIDEST_SELF_SIZED : x + Math.min(w, 220)
        expect(right, id).toBeLessThanOrEqual(left)
      }
    },
  )

  it('makes the phone’s pile wait under the ribbons instead, since the badge is most of its width', () => {
    expect(COVERS.phone.trail).toBeGreaterThan(COVERS.phone.height)
    expect(COVERS.wide).not.toHaveProperty('trail')
    expect(COVERS.landscape).not.toHaveProperty('trail')
    expect(COVERS.portrait).not.toHaveProperty('trail')
    expect(LANDINGS).not.toHaveProperty('phone')
  })

  it.each(LAYOUTS)('places the medal and the compliance label with a width: %s', (_, layout) => {
    for (const id of ['ncr-win', 'patents'] as const) {
      expect(layout[id], id).not.toBe(HIDDEN)
      expect(layout[id], id).toMatchObject({ w: expect.any(Number) as unknown })
    }
  })

  it.each(LAYOUTS)('places the three buttons, on a layer above the stickers: %s', (_, layout) => {
    for (const id of CONTROL_IDS) {
      expect(layout[id], id).not.toBe(HIDDEN)
      expect(layout[id], id).toMatchObject({ w: expect.any(Number) as unknown, z: 8 })
    }
  })

  it('gives a sticker a width on every layout or on none', () => {
    for (const { id, w } of [...placed(phone), ...placed(wide)]) {
      expect(w === undefined, id).toBe(desktop[id as keyof typeof desktop].w === undefined)
    }
  })

  it.each(LAYOUTS)('lets an employer’s tag and the heading size themselves: %s', (_, layout) => {
    for (const id of [...EMPLOYER_IDS, 'pile-title'] as const) {
      expect(layout[id], id).not.toBe(HIDDEN)
      expect(at(layout[id]).w, id).toBeUndefined()
    }
  })

  it('is hand-set on the laptop, not the tablet’s arrangement stretched', () => {
    const moved = PILE_IDS.filter((id) => wide[id].x !== desktop[id].x)

    expect(moved.length).toBeGreaterThan(PILE_IDS.length / 2)
  })
})

describe('lidPlacementCss', () => {
  const css = lidPlacementCss()

  it('compiles every arrangement into one stylesheet: three rules for a sticker of the pile, four for one of the cover', () => {
    for (const id of PILE_IDS) {
      expect(css.split(`[data-sticker="${id}"]{`), id).toHaveLength(4)
    }
    for (const id of COVER_IDS) {
      expect(css.split(`[data-sticker="${id}"]{`), id).toHaveLength(5)
    }
    expect(STICKER_IDS).toEqual([...COVER_IDS, ...PILE_IDS])
  })

  it('opens the pile’s two container queries and then the cover’s three', () => {
    expect(css.match(/@container/g)).toHaveLength(5)
    expect(css).toContain(`@container lid (max-width:${String(FRAME.phoneMaxWidthPx)}px)`)
    expect(css).toContain(`@container lid (min-width:${String(FRAME.wideMinWidthPx)}px)`)
    expect(css.match(/\[data-lid\]\{container:lid \/ inline-size\}/g)).toHaveLength(1)
  })

  it('never caps or pads the lid itself: only the pile on it stops, and only on a screen past a large desktop', () => {
    expect(css).not.toContain('data-lid-desk')
    expect(css).not.toContain('max-width:1440px')
    expect(css.match(/margin-inline:auto/g)).toHaveLength(1)
    expect(css).toContain('max-width:122.222em;margin-inline:auto}')
  })

  it('spreads the wide pile across the screen by its columns: from the left, about the middle and from the right', () => {
    const [, afterQuery = ''] = css.split('@container lid (min-width:1100px)')
    // The pile's wide rules, up to the brace that closes their query. The cover's come after.
    const [wideCss = ''] = afterQuery.split('\n}')
    const pile = wideCss.split('\n').filter((line) => line.startsWith('[data-sticker="'))
    const from = (pattern: RegExp): readonly string[] => pile.filter((line) => pattern.test(line))
    const [left, middle, right] = [
      from(/\{left:[\d.]+em;/),
      from(/\{left:calc\(50% [+-] [\d.]+em\);/),
      from(/\{left:calc\(100% - [\d.]+em\);/),
    ]

    expect(pile).toHaveLength(PILE_IDS.length)
    expect(left.length + middle.length + right.length).toBe(pile.length)
    expect(Math.min(left.length, middle.length, right.length)).toBeGreaterThan(5)
  })
})
