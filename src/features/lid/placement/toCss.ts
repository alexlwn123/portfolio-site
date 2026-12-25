import { type Artboard, type Frame, UNITS_PER_EM } from './artboards'
import {
  HIDDEN,
  type Layout,
  type PhoneLayout,
  type PhonePlacement,
  type Placement,
} from './schema'
import { COLUMN_LINES, columnOf, type SpreadPlan } from './spread'

/*
 * Compiles the pile's placements into a stylesheet. Stickers carry no inline
 * styles: each is found by its data-sticker attribute, and the phone and wide
 * arrangements are the same set of rules inside a container query each. The
 * cover's rules are compiled beside these, in coverCss.ts.
 */

export interface PileLayouts {
  /** Sticker ids in reading order. */
  readonly order: readonly string[]
  readonly wide: Layout
  /** The column each sticker of the wide board stands in, and so how it moves (spread.ts). */
  readonly spread: SpreadPlan
  readonly desktop: Layout
  readonly phone: PhoneLayout
}

const EM_DECIMALS = 3
const PERCENT = 100

/** A number as a stylesheet writes it: no more decimals than it needs, and never a negative nothing. */
function rounded(value: number): string {
  const short = Number(value.toFixed(EM_DECIMALS))
  return String(short === 0 ? 0 : short)
}

/** A length in design units, written in em. */
export function em(units: number): string {
  return `${rounded(units / UNITS_PER_EM)}em`
}

function declarations(placement: PhonePlacement): readonly string[] {
  if (placement === HIDDEN) {
    return ['display:none']
  }
  const { x, y, w, r, z } = placement
  return [
    `left:${em(x)}`,
    `top:${em(y)}`,
    ...(w === undefined ? [] : [`width:${em(w)}`]),
    `rotate:${String(r)}deg`,
    `z-index:${String(z)}`,
  ]
}

export function rule(selector: string, lines: readonly string[]): string {
  return `${selector}{${lines.join(';')}}`
}

/** A length added to, or taken from, what stands before it in a calc(). */
function signedEm(units: number): string {
  return units < 0 ? `- ${em(-units)}` : `+ ${em(units)}`
}

/**
 * Where a sticker of the wide board stands across the pile: as far from the
 * line its column keeps to as it was drawn.
 */
function spreadLeft(id: string, x: number, plan: SpreadPlan): string {
  const line = COLUMN_LINES[columnOf(plan, id)]
  return line === 0 ? em(x) : `calc(${String(line * PERCENT)}% ${signedEm(x - plan.width * line)})`
}

function spreadRule(id: string, placement: Placement | undefined, plan: SpreadPlan): string {
  if (placement === undefined) {
    throw new Error(`The sticker "${id}" has no placement on the wide board`)
  }
  const [, ...rest] = declarations(placement)
  return rule(`[data-sticker="${id}"]`, [`left:${spreadLeft(id, placement.x, plan)}`, ...rest])
}

function stickerRule(id: string, placement: PhonePlacement | undefined): string {
  if (placement === undefined) {
    throw new Error(`The sticker "${id}" has no placement`)
  }
  const selector = `[data-sticker="${id}"]`
  // Naming the stage as well outranks the display a component gives its own
  // sticker, whichever stylesheet loads last. Placed stickers keep the plain
  // selector, so that a lifted sticker's z-index can still outrank theirs.
  return placement === HIDDEN
    ? rule(`[data-lid-stage] ${selector}`, declarations(placement))
    : rule(selector, declarations(placement))
}

/** The pile as wide as the lid: its font size is the design unit, whatever the width. */
function pileRule({ width, height }: Artboard): string {
  return rule('[data-lid-pile]', [
    `font-size:calc(100cqw / ${String(width / UNITS_PER_EM)})`,
    `height:${em(height)}`,
  ])
}

/**
 * The same, for the wide board. Its unit stops growing at a cap, and past it
 * the columns spread instead, as far as the widest the pile is ever set. On
 * a screen past that the pile stands in the middle of the lid.
 */
function widePileRule({ wide, pileCapPx, pileWidestPx }: Frame): string {
  const { width, height } = wide
  return rule('[data-lid-pile]', [
    `font-size:min(calc(100cqw / ${String(width / UNITS_PER_EM)}),${rounded(pileCapPx)}px)`,
    `height:${em(height)}`,
    `max-width:${rounded(pileWidestPx / pileCapPx)}em`,
    'margin-inline:auto',
  ])
}

function query(frame: Frame, condition: string, rules: readonly string[]): readonly string[] {
  return [`@container ${frame.containerName} (${condition}){`, ...rules, '}']
}

/**
 * The desktop arrangement is the plain rules. The phone's and the wide one's
 * each sit in a container query, and the two queries never match at once. The
 * wide one's three columns spread across the screen, so each of its rules
 * says where a sticker stands from the line its column keeps to.
 */
export function toCss(layouts: PileLayouts, frame: Frame): string {
  const { order, wide, spread, desktop, phone } = layouts
  const lidRule = rule('[data-lid]', [`container:${frame.containerName} / inline-size`])
  const rulesOf = (layout: PhoneLayout): readonly string[] =>
    order.map((id) => stickerRule(id, layout[id]))

  return [
    lidRule,
    rule(':root', [
      `--phone-pile-height:calc(100% * ${String(frame.phone.height)} / ${String(frame.phone.width)})`,
    ]),
    pileRule(frame.desktop),
    ...rulesOf(desktop),
    ...query(frame, `max-width:${String(frame.phoneMaxWidthPx)}px`, [
      pileRule(frame.phone),
      ...rulesOf(phone),
    ]),
    ...query(frame, `min-width:${String(frame.wideMinWidthPx)}px`, [
      widePileRule(frame),
      ...order.map((id) => spreadRule(id, wide[id], spread)),
    ]),
    '',
  ].join('\n')
}
