import {
  foilGlowCentre,
  foilGradientTransform,
  NAME_GLOW_FIELD,
} from '../../stickers/geometry/foil'
import { paintRef, SHARED_IDS } from '../../stickers/svgIds'
import type { Env } from './env'
import { createLightLoop, type LightLoop } from './lightLoop'
import { lampUnder, lampValue, type Point } from './lightMath'
import type { Ticker } from './ticker'

/*
 * Puts the lamp into the page. On the lid that is two custom properties,
 * --lamp-x and --lamp-y. The stylesheets turn those into every shadow and
 * every peeling corner's highlight.
 *
 * Foil is given the lamp itself, because it is turned more often than the lid
 * is written (see lightLoop.ts). For CSS foil, marked data-foil, that is the
 * lamp as its own sticker sees it, --lx and --ly. For SVG foil it is the
 * vector of the gradient and the centre of the name's glow, attributes that
 * a stylesheet cannot reach in every browser. Either is written only while
 * its sticker is on screen.
 *
 * A sticker follows the lamp only while it carries data-lit, which it does
 * while it is on screen: see Sticker.module.css.
 */

/** A piece of CSS foil, and the sticker it is on. */
interface Sheet {
  readonly element: HTMLElement
  readonly sticker: Element | null
}

interface Foil {
  readonly sheets: readonly Sheet[]
  /** The gradient the name and the hex badge are filled with. */
  readonly sheen: Element | null
  /** The hot spot on the name. */
  readonly glow: Element | null
  /** The stickers that are filled with either of those two. */
  readonly stickers: readonly Element[]
}

const GLOW_ID_SUFFIX = '-glow'

function foilOf(lid: HTMLElement): Foil {
  const users = lid.querySelectorAll(`[fill="${paintRef(SHARED_IDS.foil)}"]`)
  const stickers = [...users].flatMap((user) => user.closest('[data-sticker]') ?? [])
  const sheets = [...lid.querySelectorAll<HTMLElement>('[data-foil]')]
  return {
    sheets: sheets.map((element) => ({ element, sticker: element.closest('[data-sticker]') })),
    sheen: lid.ownerDocument.getElementById(SHARED_IDS.foil),
    glow: lid.querySelector(`radialGradient[id$="${GLOW_ID_SUFFIX}"]`),
    stickers: [...new Set(stickers)],
  }
}

function writeSheen({ sheen, glow }: Foil, lamp: Point): void {
  const { cx, cy } = foilGlowCentre(lamp, NAME_GLOW_FIELD)
  sheen?.setAttribute('gradientTransform', foilGradientTransform(lamp))
  glow?.setAttribute('cx', cx)
  glow?.setAttribute('cy', cy)
}

function writeLamp(lid: HTMLElement, { x, y }: Point): void {
  lid.style.setProperty('--lamp-x', lampValue(x))
  lid.style.setProperty('--lamp-y', lampValue(y))
}

function writeSheet({ element }: Sheet, { x, y }: Point): void {
  element.style.setProperty('--lx', lampValue(x))
  element.style.setProperty('--ly', lampValue(y))
}

/** Turns the foil on the stickers given, and no other. */
function turnFoil(foil: Foil, on: readonly Element[], lamp: Point): void {
  if (foil.stickers.some((sticker) => on.includes(sticker))) {
    writeSheen(foil, lamp)
  }
  for (const sheet of foil.sheets) {
    if (sheet.sticker !== null && on.includes(sheet.sticker)) {
      writeSheet(sheet, lamp)
    }
  }
}

/**
 * Starts the light. Returns its loop, or null where the lamp must not or
 * cannot move: under reduced motion, and without IntersectionObserver.
 */
export function installLight(lid: HTMLElement, env: Env, ticker: Ticker): LightLoop | null {
  if (env.reducedMotion || env.onScreen === null) {
    return null
  }
  const foil = foilOf(lid)
  let lit: readonly Element[] = []

  const loop = createLightLoop({
    ticker,
    timers: env.timers,
    turn: (lamp) => {
      turnFoil(foil, lit, lamp)
    },
    write: (lamp) => {
      writeLamp(lid, lamp)
    },
  })

  const screen = env.onScreen((sticker, onScreen) => {
    lit = onScreen ? [...lit, sticker] : lit.filter((other) => other !== sticker)
    sticker.toggleAttribute('data-lit', onScreen)
    if (onScreen) {
      turnFoil(foil, [sticker], loop.lamp())
    }
    loop.show(lit.length > 0)
  })
  for (const sticker of lid.querySelectorAll('[data-sticker]')) {
    screen.watch(sticker)
  }

  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') {
      const pointer = { x: event.clientX, y: event.clientY }
      loop.follow(lampUnder(pointer, lid.getBoundingClientRect()))
    }
  }
  lid.addEventListener('pointermove', onMove, { passive: true })
  lid.addEventListener('pointerleave', loop.drift, { passive: true })
  loop.drift()
  return loop
}
