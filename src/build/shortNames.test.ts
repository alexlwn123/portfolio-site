// @vitest-environment node
import type { HookParameters } from 'astro'
import { describe, expect, it, vi } from 'vitest'

import { createNamer, shortNames } from './shortNames'

type Setup = HookParameters<'astro:config:setup'>

const ROOT = '/site'
const CUE = '/site/src/Cue.module.css'

describe('short class names', () => {
  it('are a few letters and digits, and start with a letter', () => {
    const nameOf = createNamer(ROOT)

    for (let index = 0; index < 500; index += 1) {
      expect(nameOf(`name${String(index)}`, `/site/src/${String(index % 7)}.css`, '')).toMatch(
        /^[a-z][a-z0-9]{4}$/,
      )
    }
  })

  it('are the same in every build and every checkout, and differ by file and by name', () => {
    const name = createNamer(ROOT)('cue', CUE, '')

    expect(createNamer(ROOT)('cue', CUE, '')).toBe(name)
    expect(createNamer('/elsewhere')('cue', '/elsewhere/src/Cue.module.css', '')).toBe(name)
    expect(createNamer(ROOT)('quiet', CUE, '')).not.toBe(name)
    expect(createNamer(ROOT)('cue', '/site/src/Other.module.css', '')).not.toBe(name)
  })

  it('keep an animation’s own name in it, for whoever reads the page’s animations', () => {
    const css = '.arrow { animation: cue-nod 1s } @keyframes cue-nod { to { opacity: 0 } }'

    expect(createNamer(ROOT)('cue-nod', CUE, css)).toMatch(/^cue-nod_[a-z][a-z0-9]{4}$/)
    expect(createNamer(ROOT)('arrow', CUE, css)).toMatch(/^[a-z][a-z0-9]{4}$/)
  })

  it('stop the build when two of them come out the same', () => {
    const nameOf = createNamer(ROOT, () => 'aaaaa')

    expect(nameOf('cue', CUE, '')).toBe('aaaaa')
    expect(nameOf('cue', CUE, '')).toBe('aaaaa')
    expect(() => nameOf('quiet', CUE, '')).toThrow(/src\/Cue\.module\.css.*cue.*quiet/s)
  })

  it.each([
    ['build', 1],
    ['dev', 0],
  ] as const)('are given in a %s run %i times', (command, times) => {
    const updateConfig = vi.fn()
    const options = { command, updateConfig, config: { root: new URL('file:///site/') } }

    void shortNames().hooks['astro:config:setup']?.(options as unknown as Setup)

    expect(updateConfig).toHaveBeenCalledTimes(times)
  })
})
