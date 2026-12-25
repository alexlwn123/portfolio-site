import {
  DRIFT_CAUGHT_WITHIN,
  driftAt,
  LAMP_REST,
  lampValue,
  lidMayWait,
  type Point,
  stepLamp,
} from './lightMath'
import { createStore, type Store } from './store'
import type { Task, Ticker, Timers } from './ticker'

/*
 * When the lamp moves. It follows a target (the pointer, or a tilted phone)
 * a frame at a time until it has settled, and then asks for no more frames.
 * With nothing to follow it drifts, so slowly that it needs a frame only a
 * few times a second: one frame, then a rest on a timer. Off screen it does
 * nothing at all, and neither does it while the page scrolls: every step of
 * the lamp has the browser paint, and those frames belong to the scroll. Under
 * reduced motion this loop is never made.
 *
 * It lights two things. Foil shows the smallest step of the lamp, so it is
 * turned at every one. The lid is every sticker on the screen with a shadow to
 * cast, so writing it has the browser draw them all again. While the lamp
 * drifts, that waits until a shadow would have moved by about half a pixel,
 * which takes a second or more. Shadows ease from one place to the next.
 */

/** How long the drifting lamp rests between frames. */
export const DRIFT_INTERVAL_MS = 200

export interface LightLoopDeps {
  readonly ticker: Ticker
  readonly timers: Timers
  /** Turns the foil to the lamp. Called only when it has moved by something that shows. */
  readonly turn: (lamp: Point) => void
  /** Puts the lamp on the lid. The same, but only now and then while the lamp drifts. */
  readonly write: (lamp: Point) => void
}

export interface LightLoop {
  /** Sends the lamp towards a point on the lid. */
  readonly follow: (target: Point) => void
  /** Lets the lamp wander: there is no pointer to follow. */
  readonly drift: () => void
  /** Says whether any of the lid is on screen. */
  readonly show: (visible: boolean) => void
  /** Holds the lamp where it is, and lets it go: then everything is lit again, for what has come on since. */
  readonly hold: (held: boolean) => void
  /** Where the lamp is now. */
  readonly lamp: () => Point
  /** True while the loop is asking for frames. */
  readonly running: () => boolean
}

interface Model {
  readonly lamp: Point
  readonly target: Point
  readonly drifting: boolean
  readonly visible: boolean
  readonly held: boolean
  readonly settled: boolean
  /** The timer a drifting lamp is resting on, if it is. */
  readonly nap: number | null
  /** The lamp as it was last put on the lid. Null when everything is to be lit again, wherever it was. */
  readonly onLid: Point | null
  /** When the lamp last moved, by the frame clock. Null when that says nothing. */
  readonly steppedAt: number | null
}

const AT_REST: Model = Object.freeze({
  lamp: LAMP_REST,
  target: LAMP_REST,
  drifting: false,
  visible: false,
  held: false,
  settled: true,
  nap: null,
  onLid: LAMP_REST,
  steppedAt: null,
})

/** Says whether two places of the lamp come out the same in the page. */
function looksTheSame(one: Point, other: Point): boolean {
  return lampValue(one.x) === lampValue(other.x) && lampValue(one.y) === lampValue(other.y)
}

interface Context {
  readonly model: Store<Model>
  readonly ticker: Ticker
  readonly timers: Timers
  readonly task: Task
}

/**
 * One frame of the lamp. It covers the time since it last moved, by the clock
 * and not by the count of frames: a drifting lamp wakes from a rest with the
 * whole rest to cover, and slow frames mean fewer steps, not a slower lamp.
 */
function advance(model: Model, dtMs: number, nowMs: number): Model {
  const sinceMs = model.steppedAt === null ? dtMs : nowMs - model.steppedAt
  const { at, settled } = model.drifting
    ? stepLamp(model.lamp, driftAt(nowMs), sinceMs, DRIFT_CAUGHT_WITHIN)
    : stepLamp(model.lamp, model.target, sinceMs)
  return { ...model, lamp: at, settled, steppedAt: nowMs }
}

/** Ends a rest, if the lamp is on one. */
function rouse({ model, timers }: Context): void {
  const { nap } = model.get()
  if (nap !== null) {
    timers.clear(nap)
    model.set({ ...model.get(), nap: null })
  }
}

/** Starts the frames, if there is a lid on screen to light. */
function wake(context: Context): void {
  const { model, ticker, task } = context
  rouse(context)
  if (model.get().visible && !model.get().held) {
    model.set({ ...model.get(), settled: false })
    ticker.run(task)
  }
}

/** One frame: the lamp moves, lights what shows it, and rests if it has caught its drift. */
function frame(
  context: Context,
  { turn, write }: Pick<LightLoopDeps, 'turn' | 'write'>,
  dtMs: number,
  nowMs: number,
): boolean {
  const { model, timers } = context
  const before = model.get()
  const next = advance(before, dtMs, nowMs)
  const rests = next.settled && next.drifting
  const nap = rests
    ? timers.set(() => {
        wake(context)
      }, DRIFT_INTERVAL_MS)
    : null
  const waits = rests && before.onLid !== null && lidMayWait(next.lamp, before.onLid)
  const onLid = waits ? before.onLid : next.lamp
  model.set({ ...next, nap, onLid })
  if (before.onLid === null || !looksTheSame(next.lamp, before.lamp)) {
    turn(next.lamp)
  }
  if (before.onLid === null || !looksTheSame(onLid, before.onLid)) {
    write(onLid)
  }
  return !next.settled
}

/** Stops everything where it is: no frame is wanted and no timer is running. */
function still(context: Context): void {
  const { model, ticker, task } = context
  rouse(context)
  model.set({ ...model.get(), settled: true, steppedAt: null })
  ticker.drop(task)
}

function follow(context: Context, target: Point): void {
  const { model } = context
  const { drifting, settled, target: was, steppedAt } = model.get()
  const moved = drifting || target.x !== was.x || target.y !== was.y
  // A lamp that was settled starts its clock again: the time it sat still is not time to cover.
  model.set({ ...model.get(), target, drifting: false, steppedAt: settled ? null : steppedAt })
  if (moved || !settled) {
    wake(context)
  }
}

function show(context: Context, visible: boolean): void {
  const { model } = context
  model.set({ ...model.get(), visible })
  if (visible) {
    wake(context)
  } else {
    still(context)
  }
}

function hold(context: Context, held: boolean): void {
  const { model } = context
  model.set({ ...model.get(), held })
  if (held) {
    still(context)
  } else {
    model.set({ ...model.get(), onLid: null })
    wake(context)
  }
}

export function createLightLoop({ ticker, timers, turn, write }: LightLoopDeps): LightLoop {
  const model = createStore(AT_REST)
  const context: Context = {
    model,
    ticker,
    timers,
    task: { update: (dtMs, nowMs) => frame(context, { turn, write }, dtMs, nowMs) },
  }

  return {
    follow: (target) => {
      follow(context, target)
    },
    drift: () => {
      model.set({ ...model.get(), drifting: true })
      wake(context)
    },
    show: (visible) => {
      show(context, visible)
    },
    hold: (held) => {
      hold(context, held)
    },
    lamp: () => model.get().lamp,
    running: () => !ticker.idle() && !model.get().settled,
  }
}
