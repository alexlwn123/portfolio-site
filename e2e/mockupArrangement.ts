import { ARTBOARDS } from '../src/features/lid/placement/artboards'
import { STICKER_IDS, type StickerId } from '../src/features/lid/stickers'

/*
 * Where design/mockups/01-first-screen.html stuck each sticker: its own --x,
 * --y, --w, --r and --z, on an artboard 728 by 1300. The lid's arrangement
 * has moved on since: it is a cover and a pile now, each with artboards of
 * its own (see "Round 3" in design/mockups/DEVIATIONS.md). So the comparison
 * with the mockup first takes the two blocks away and puts the lid's stickers
 * back on one stage, where the mockup had them. What is compared is how each
 * sticker is drawn, not where it is stuck.
 *
 * Some of the mockup's stickers are gone from the lid, and some have been cut
 * again since, in another colour or at another size (see "At a glance, in
 * groups" in the same file). Those are taken off both pages, so that every
 * sticker still drawn as the mockup drew it stays held to it.
 */

interface Place {
  readonly x: number
  readonly y: number
  readonly w?: number
  readonly r: number
  readonly z: number
}

/** The mockup is one unit to the pixel at this width, and this tall. */
export const MOCKUP_SIZE = Object.freeze({ width: ARTBOARDS.desktop.width, height: 1300 })

/** Every sticker the lid still draws as the mockup did, by the id the lid gives it. */
export const MOCKUP_ARRANGEMENT = Object.freeze({
  name: { x: 14, y: 30, w: 470, r: -4, z: 6 },
  lanyard: { x: 458, y: -40, w: 260, r: 0, z: 2 },
  badge: { x: 458, y: -40, w: 260, r: 0, z: 9 },
  hello: { x: 26, y: 314, w: 410, r: 1.5, z: 5 },
  cv: { x: 20, y: 456, w: 226, r: -3, z: 8 },
  'wins-count': { x: 264, y: 434, w: 190, r: 9, z: 7 },
  'organized-count': { x: 26, y: 532, w: 212, r: -8, z: 6 },
  'last-pay-wins': { x: 404, y: 836, w: 196, r: 6, z: 6 },
  'arion-parking': { x: 606, y: 868, w: 112, r: -7, z: 6 },
  'clawthing-store': { x: 6, y: 976, w: 210, r: 5, z: 7 },
  'pleb-fm': { x: 228, y: 1010, w: 232, r: -2, z: 6 },
  'bitcoin-plus-plus': { x: 598, y: 1026, w: 126, r: 7, z: 7 },
} satisfies Partial<Record<StickerId, Place>>)

/** On both, but cut again since the mockup: a colour, a size or a proportion of its own. */
export const RECUT_SINCE = [
  'latest-win',
  'city-florianopolis',
  'city-nairobi',
  'city-taipei',
  'city-riga',
  'city-istanbul',
  'city-toronto',
  'city-austin',
  'city-berlin',
  'workshop',
  'elsewhere',
] as const satisfies readonly StickerId[]

/** Where the mockup stuck what the comparison leaves out: the recut stickers, then the removed ones. */
const LEFT_OUT_OF_MOCKUP: readonly (readonly [what: string, x: number, y: number])[] = [
  ['latest win', 212, 636],
  ['Florianópolis', 330, 776],
  ['Nairobi', 8, 770],
  ['Taipei', 98, 790],
  ['Riga', 174, 776],
  ['Istanbul', 232, 794],
  ['Toronto', 556, 788],
  ['Austin', 644, 806],
  ['Berlin', 476, 800],
  ['workshop', 20, 850],
  ['elsewhere', -26, 1222],
  ['more elsewhere', 372, 1236],
  ['Lightning Welder', 446, 1046],
  ['phrase', 24, 1172],
  ['saved spot', 236, 1110],
  ['upper bolt', 436, 392],
  ['lower bolt', 652, 1168],
]

/**
 * How each of them is found on the mockup, which gives its stickers no ids:
 * by the place written on it. The tally's place is in the mockup's stylesheet.
 */
export const LEFT_OUT_SELECTORS: readonly (readonly [what: string, selector: string])[] = [
  ...LEFT_OUT_OF_MOCKUP.map(
    ([what, x, y]) => [what, `[style^="--x:${String(x)};--y:${String(y)};"]`] as const,
  ),
  ['tally', '.tally'],
]

const COMPARED: readonly string[] = [...Object.keys(MOCKUP_ARRANGEMENT), ...RECUT_SINCE]

/** Stuck on since the mockup was approved, so it has nothing to be compared with. */
export const ADDED_SINCE = STICKER_IDS.filter((id) => !COMPARED.includes(id))

function px(value: number): string {
  return `${String(value)}px`
}

/**
 * The lid as one stage again: the cover, its column and the pile stop being
 * blocks that stickers are placed against, take no room, and count one unit
 * to the pixel, as the mockup does at its own width.
 */
function oneStageCss(): string {
  const blocks = ['[data-lid-cover]', '[data-lid-board]', '[data-lid-pile]']
    .map((block) => `[data-lid-stage] ${block}`)
    .join(',')
  const flat = [
    'position:static',
    'width:auto',
    'max-width:none',
    'height:0',
    'min-height:0',
    'margin:0',
    'font-size:10px',
  ]

  return [
    `[data-lid-stage]{height:${px(MOCKUP_SIZE.height)}}`,
    `${blocks}{${flat.join(';')}}`,
  ].join('\n')
}

/**
 * A stylesheet that lays the lid out as the mockup is laid out: every sticker
 * the two draw alike goes back to the mockup's place, and what has been added
 * or recut since is taken off. It is written for the mockup's own width only.
 */
export function mockupArrangementCss(): string {
  const placed = Object.entries<Place>(MOCKUP_ARRANGEMENT).map(([id, { x, y, w, r, z }]) => {
    const lines = [
      `left:${px(x)}`,
      `top:${px(y)}`,
      // The cover measures some of its stickers from the right or from the bottom.
      'right:auto',
      'bottom:auto',
      ...(w === undefined ? [] : [`width:${px(w)}`]),
      `rotate:${String(r)}deg`,
      `z-index:${String(z)}`,
    ]
    return `[data-lid-stage] [data-sticker="${id}"]{${lines.join(';')}}`
  })
  const removed = [...ADDED_SINCE, ...RECUT_SINCE].map(
    (id) => `[data-lid-stage] [data-sticker="${id}"]{display:none}`,
  )

  return [oneStageCss(), ...placed, ...removed].join('\n')
}
