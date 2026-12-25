import type { Env } from './env'

/*
 * Rests what loops for ever while nobody can see it: the cue's arrow, the
 * jukebox's bars, the cursor, the hand and the "on air" sign, and with them
 * the sparks on the name, which stop by themselves but not soon. An animation
 * that is off the screen still has the browser make sixty frames a second,
 * and one of them anywhere keeps the whole page from ever being idle.
 *
 * Whatever holds such an animation is marked data-loops where it is drawn.
 * base.css pauses what is marked as resting, so a loop goes on from where it
 * stopped. Without the script nothing rests, and nothing looks different.
 */

const LOOPS = 'data-loops'
const RESTING = 'resting'

export function installLoops(doc: Document, env: Env): void {
  if (env.reducedMotion || env.onScreen === null) {
    return
  }
  const screen = env.onScreen((element, onScreen) => {
    element.setAttribute(LOOPS, onScreen ? '' : RESTING)
  })
  for (const element of doc.querySelectorAll(`[${LOOPS}]`)) {
    screen.watch(element)
  }
}
