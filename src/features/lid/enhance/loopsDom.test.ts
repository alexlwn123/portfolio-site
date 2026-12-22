import { beforeEach, describe, expect, it } from 'vitest'

import { fakeEnv } from '../../../test/lidFixture'
import { installLoops } from './loopsDom'

function loop(id: string): Element {
  const found = document.getElementById(id)
  if (!found) {
    throw new Error(`No #${id} in the fixture`)
  }
  return found
}

beforeEach(() => {
  document.body.innerHTML = `
    <main>
      <div data-lid><svg id="arrow" data-loops></svg></div>
      <section><span id="bars" data-loops><i></i></span><p id="still">Still</p></section>
    </main>`
})

describe('what loops for ever', () => {
  it('is watched wherever it is on the page, and nothing else is', () => {
    const env = fakeEnv()
    installLoops(document, env)

    expect(env.watched()).toEqual([loop('arrow'), loop('bars')])
  })

  it('rests while it is off the screen, and goes on when it is back', () => {
    const env = fakeEnv()
    installLoops(document, env)

    env.report(loop('bars'), false)
    expect(loop('bars')).toHaveAttribute('data-loops', 'resting')
    expect(loop('arrow')).toHaveAttribute('data-loops', '')

    env.report(loop('bars'), true)
    expect(loop('bars')).toHaveAttribute('data-loops', '')
  })

  it('is left alone under reduced motion, where the stylesheet has stopped it already', () => {
    const env = fakeEnv({ reducedMotion: true })
    installLoops(document, env)

    expect(env.watched()).toEqual([])
  })

  it('goes on as it did where the browser cannot say what is on the screen', () => {
    expect(() => {
      installLoops(document, fakeEnv({ onScreen: null }))
    }).not.toThrow()
    expect(loop('bars')).toHaveAttribute('data-loops', '')
  })
})
