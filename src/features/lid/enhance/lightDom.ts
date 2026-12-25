import {
  foilGlowCentre,
  foilGradientTransform,
  NAME_GLOW_FIELD,
} from '../../stickers/geometry/foil'
import { paintRef, SHARED_IDS } from '../../stickers/svgIds'
import type { Env } from './env'
import { createLightLoop, type LightLoop } from './lightLoop'
import { lampUnder, lampValue, type Point } from './lightMath'
import { setVars } from './style'
import type { Ticker } from './ticker'

/*
 * Puts the lamp into the page: two custom properties, --lx and --ly, on each
 * sticker that is on the screen. The stylesheets turn those into its shadow
 * and its peeling corner's highlight.
 *
 * Foil is turned more often than its sticker is told of the lamp (see
 * lightLoop.ts). CSS foil, marked data-foil, is given the same two properties
 * for itself. SVG foil is given the vector of the gradient and the centre of
 * the name's glow, attributes that a stylesheet cannot reach in every browser.
 * Either is written only while its sticker is on screen.
 *
 * A scroll lights nothing: whatever comes on the screen or back to it is as
 * it was, and all of it is told where the lamp is when the scroll stops.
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

/** Tells an element where the lamp is. */
function tell(element: Element, { x, y }: Point): void {
  if (element instanceof HTMLElement) {
    setVars(element, { '--lx': lampValue(x), '--ly': lampValue(y) })
  }
}

/** Turns the foil on the stickers given, and no other. */
function turnFoil(foil: Foil, on: readonly Element[], lamp: Point): void {
  if (foil.stickers.some((sticker) => on.includes(sticker))) {
    writeSheen(foil, lamp)
  }
  for (const sheet of foil.sheets) {
    if (sheet.sticker !== null && on.includes(sheet.sticker)) {
      tell(sheet.element, lamp)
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
  let scrolling = false

  const loop = createLightLoop({
    ticker,
    timers: env.timers,
    turn: (lamp) => {
      turnFoil(foil, lit, lamp)
    },
    write: (lamp) => {
      for (const sticker of lit) {
        tell(sticker, lamp)
      }
    },
  })

  const screen = env.onScreen((sticker, onScreen) => {
    lit = onScreen ? [...lit, sticker] : lit.filter((other) => other !== sticker)
    if (onScreen && !scrolling) {
      turnFoil(foil, [sticker], loop.lamp())
      tell(sticker, loop.lamp())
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
  env.onScrolling((moving) => {
    scrolling = moving
    loop.hold(moving)
  })
  loop.drift()
  return loop
}
