import { beforeEach, describe, expect, it } from 'vitest'

import { fakeEnv, lidFixture, type LidFixture, pointer } from '../../../test/lidFixture'
import { installLight } from './lightDom'
import { DRIFT_INTERVAL_MS } from './lightLoop'
import { createTicker } from './ticker'

let fixture: LidFixture

/** The lamp as an element was last told of it. */
function lampOf(element: HTMLElement): readonly [string, string] {
  return [element.style.getPropertyValue('--lx'), element.style.getPropertyValue('--ly')]
}

beforeEach(() => {
  fixture = lidFixture()
})

describe('lighting the lid', () => {
  it('never runs under reduced motion: the lamp stays at rest and nothing is watched', () => {
    const env = fakeEnv({ reducedMotion: true })
    const loop = installLight(fixture.lid, env, createTicker(env.frames))

    pointer(fixture.lid, 'pointermove', { x: 900, y: 900 })

    expect(loop).toBeNull()
    expect(env.watched()).toEqual([])
    expect(env.frames.pending()).toBe(0)
    expect(env.timers.pending()).toBe(0)
    expect(fixture.lid.getAttribute('style')).toBeNull()
  })

  it('does not run where stickers cannot be watched coming on screen', () => {
    const env = fakeEnv({ onScreen: null })

    expect(installLight(fixture.lid, env, createTicker(env.frames))).toBeNull()
    expect(env.frames.pending()).toBe(0)
  })

  it('watches every sticker, and tells only the ones on screen where the lamp goes', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    const all = [...fixture.lid.querySelectorAll('[data-sticker]')]

    expect(env.watched()).toEqual(all)
    expect(document.querySelectorAll('[style]')).toHaveLength(0)

    env.report(fixture.sticker('cv'), true)
    env.report(fixture.sticker('pleb-fm'), true)
    env.report(fixture.sticker('cv'), false)
    pointer(fixture.lid, 'pointermove', { x: 800, y: 450 })
    env.frames.flush(600)

    expect(lampOf(fixture.sticker('pleb-fm'))).toEqual(['0.8', '0.25'])
    // It was told as it came on the screen, and keeps that: nothing off the screen is drawn again.
    expect(lampOf(fixture.sticker('cv'))).toEqual(['0.35', '0.3'])
    expect(lampOf(fixture.sticker('ncr-win'))).toEqual(['', ''])
  })

  it('tells a sticker where the lamp is as it comes on the screen of a page that is still', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    env.report(fixture.sticker('pleb-fm'), true)
    pointer(fixture.lid, 'pointermove', { x: 800, y: 450 })
    env.frames.flush(600)

    env.report(fixture.sticker('cv'), true)

    expect(lampOf(fixture.sticker('cv'))).toEqual(['0.8', '0.25'])
  })

  it('lights nothing again while the page scrolls, and catches everything up when it stops', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    const foil = document.getElementById('lid-foil')
    env.report(fixture.sticker('cv'), true)
    pointer(fixture.lid, 'pointermove', { x: 800, y: 450 })
    env.frames.flush(600)

    env.scroll(true)
    env.report(fixture.sticker('pleb-fm'), true)
    env.report(fixture.sticker('lightning-welder'), true)
    expect(env.frames.flush(600)).toBe(0)
    expect(env.timers.pending()).toBe(0)
    expect(lampOf(fixture.sticker('pleb-fm'))).toEqual(['', ''])
    expect(foil).toHaveAttribute('gradientTransform', 'at rest')

    env.scroll(false)
    env.frames.flush(600)
    expect(lampOf(fixture.sticker('pleb-fm'))).toEqual(['0.8', '0.25'])
    expect(foil).not.toHaveAttribute('gradientTransform', 'at rest')
  })

  it('does no work while every sticker is off screen', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))

    pointer(fixture.lid, 'pointermove', { x: 900, y: 900 })

    expect(env.frames.pending()).toBe(0)
    expect(env.timers.pending()).toBe(0)
  })

  it('moves the lamp to the pointer by writing two variables on each sticker, then stops', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    env.report(fixture.sticker('cv'), true)

    pointer(fixture.lid, 'pointermove', { x: 800, y: 450 })
    const ran = env.frames.flush(600)

    expect(lampOf(fixture.sticker('cv'))).toEqual(['0.8', '0.25'])
    expect(ran).toBeLessThan(120)
    expect(env.frames.pending()).toBe(0)
    expect(env.timers.pending()).toBe(0)
    expect(fixture.sticker('cv').style).toHaveLength(2)
    expect(document.querySelectorAll('[style]')).toHaveLength(1)
  })

  it('leaves the lamp alone under a finger: a touch is for scrolling', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    env.report(fixture.sticker('cv'), true)
    env.frames.flush(600)

    pointer(fixture.lid, 'pointermove', { x: 800, y: 450, pointerType: 'touch' })
    env.frames.flush(600)

    expect(lampOf(fixture.sticker('cv'))).not.toEqual(['0.8', '0.25'])
  })

  it('drifts when there is no pointer: before one arrives, and after it leaves', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    env.report(fixture.sticker('cv'), true)
    env.frames.flush(600)
    expect(env.timers.pending()).toBe(1)

    pointer(fixture.lid, 'pointermove', { x: 800, y: 450 })
    env.frames.flush(600)
    expect(env.timers.pending()).toBe(0)

    pointer(fixture.lid, 'pointerleave')
    env.frames.flush(600)
    expect(env.timers.pending()).toBe(1)
    expect(env.frames.pending()).toBe(0)
  })

  it('stops altogether when the last sticker leaves the screen', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    env.report(fixture.sticker('cv'), true)
    env.frames.flush(600)

    env.report(fixture.sticker('cv'), false)

    expect(env.timers.pending()).toBe(0)
    expect(env.frames.pending()).toBe(0)
  })

  it('moves the SVG foil with the lamp while a sticker cut from it is on screen', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    const foil = document.getElementById('lid-foil')
    const glow = document.getElementById('name-glow')
    env.report(fixture.sticker('name'), true)

    pointer(fixture.lid, 'pointermove', { x: 1000, y: 1800 })
    env.frames.flush(600)

    expect(foil).toHaveAttribute('gradientTransform', 'translate(130 0) rotate(20 240 140)')
    expect(glow).toHaveAttribute('cx', '480')
    expect(glow).toHaveAttribute('cy', '300')
  })

  it('turns each piece of CSS foil by itself, between the times its sticker is told', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    const roles = fixture.sticker('badge').querySelector<HTMLElement>('[data-foil]')
    env.report(fixture.sticker('badge'), true)
    env.frames.flush(600)
    const told = lampOf(fixture.sticker('badge'))

    const seen = [1, 2, 3].map(() => {
      env.timers.fire()
      env.frames.step(env.frames.now() + DRIFT_INTERVAL_MS)
      return roles?.style.getPropertyValue('--lx')
    })

    expect(new Set(seen).size).toBe(seen.length)
    expect(lampOf(fixture.sticker('badge'))).toEqual(told)
  })

  it('leaves CSS foil alone while its sticker is off screen, and catches it up after', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    const roles = fixture.sticker('badge').querySelector<HTMLElement>('[data-foil]')
    env.report(fixture.sticker('cv'), true)

    pointer(fixture.lid, 'pointermove', { x: 800, y: 450 })
    env.frames.flush(600)
    expect(roles?.getAttribute('style')).toBeNull()

    env.report(fixture.sticker('badge'), true)
    expect(roles?.style.getPropertyValue('--lx')).toBe('0.8')
    expect(roles?.style.getPropertyValue('--ly')).toBe('0.25')
  })

  it('leaves the SVG foil alone while nothing cut from it is on screen, and catches it up after', () => {
    const env = fakeEnv()
    installLight(fixture.lid, env, createTicker(env.frames))
    const foil = document.getElementById('lid-foil')
    env.report(fixture.sticker('cv'), true)

    pointer(fixture.lid, 'pointermove', { x: 1000, y: 1800 })
    env.frames.flush(600)
    expect(foil).toHaveAttribute('gradientTransform', 'at rest')

    env.report(fixture.sticker('lightning-welder'), true)
    expect(foil).toHaveAttribute('gradientTransform', 'translate(130 0) rotate(20 240 140)')
  })
})
