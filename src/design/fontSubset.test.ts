// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { cutFont, FONT_CUTS, FONT_DIR, SUBSET_CHARACTERS, unicodeRange } from './fontSubset'

const require = createRequire(import.meta.url)
const css = readFileSync(resolve(import.meta.dirname, 'fonts.css'), 'utf8')

/** The @font-face rules of a stylesheet, each as its descriptors by name. */
function faces(sheet: string): readonly Readonly<Record<string, string>>[] {
  return [...sheet.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body = '']) =>
    Object.fromEntries(
      [...body.matchAll(/([a-z-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [
        name,
        value.replaceAll(/\s+/g, ' ').trim(),
      ]),
    ),
  )
}

const HEADER_BYTES = 48
const KNOWN_TAG = 0x3f
const TRANSFORMED = new Set([10, 11])

/** A variable-length number at an offset: its value, and where the next one starts. */
function base128(font: Buffer, offset: number, value = 0): readonly [number, number] {
  const byte = font.readUInt8(offset)
  const sum = value * 0x80 + (byte & 0x7f)
  return byte & 0x80 ? base128(font, offset + 1, sum) : [sum, offset + 1]
}

/**
 * The tables in a WOFF2 file, by the format's own number for each (kern is
 * 19, GPOS 27) or by name where it has none. glyf and loca are written with a
 * second length after the first.
 */
function tablesOf(font: Buffer): readonly (string | number)[] {
  const read = (left: number, offset: number): readonly (string | number)[] => {
    if (left === 0) {
      return []
    }
    const flags = font.readUInt8(offset)
    const known = flags & KNOWN_TAG
    const named = known === KNOWN_TAG
    const [, next] = base128(font, offset + (named ? 5 : 1))
    const transformed = TRANSFORMED.has(known) !== (flags >> 6 === 3)
    const tag = named ? font.toString('latin1', offset + 1, offset + 5) : known
    return [tag, ...read(left - 1, transformed ? base128(font, next)[1] : next)]
  }
  return read(font.readUInt16BE(12), HEADER_BYTES)
}

describe('the characters the site’s fonts are cut down to', () => {
  it('are each listed once, and hold everything on an English keyboard', () => {
    const characters = Array.from(SUBSET_CHARACTERS)

    expect(new Set(characters).size).toBe(characters.length)
    for (const character of 'AZaz09 !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~') {
      expect(SUBSET_CHARACTERS).toContain(character)
    }
  })

  it('come with both cases of each letter, since a label may shout any of them', () => {
    for (const character of SUBSET_CHARACTERS) {
      expect(SUBSET_CHARACTERS, character).toContain(character.toUpperCase())
      expect(SUBSET_CHARACTERS, character).toContain(character.toLowerCase())
    }
  })
})

describe('unicodeRange', () => {
  it('writes runs as spans and strays alone, in order', () => {
    expect(unicodeRange('cab×')).toBe('U+61-63, U+D7')
    expect(unicodeRange('’a')).toBe('U+61, U+2019')
  })
})

describe('the cut fonts', () => {
  it('are declared for exactly the characters they hold', () => {
    const declared = faces(css)

    expect(declared).toHaveLength(FONT_CUTS.length)
    for (const face of declared) {
      expect(face['unicode-range']).toBe(unicodeRange(SUBSET_CHARACTERS))
    }
  })

  it.each(FONT_CUTS)(
    '$file stands in front of the whole font it was cut from, as the same face',
    ({ file, sheet, source }) => {
      const cut = faces(css).find(({ src }) => src?.includes(`./fonts/${file}`))
      const whole = faces(readFileSync(require.resolve(sheet), 'utf8')).find(({ src }) =>
        src?.includes(source.split('/').at(-1) ?? source),
      )

      // Any difference here would make it a face of its own, and not a part of this one.
      for (const name of ['font-family', 'font-style', 'font-weight', 'font-stretch']) {
        expect(cut?.[name], name).toBe(whole?.[name])
      }
      expect(cut?.['font-display']).toBe('swap')
    },
  )

  it.each(FONT_CUTS)(
    '$file is what `pnpm fonts` makes from the package installed',
    async (font) => {
      const committed = readFileSync(resolve(FONT_DIR, font.file))

      expect((await cutFont(font)).equals(committed), 'run `pnpm fonts` and commit').toBe(true)
    },
  )

  /* A font may space its letters by the old kern table, which the subsetter leaves out. */
  it.each(FONT_CUTS)('$file keeps every table of the whole font', ({ file, source }) => {
    const cut = tablesOf(readFileSync(resolve(FONT_DIR, file)))
    const whole = tablesOf(readFileSync(require.resolve(source)))

    expect(whole.length).toBeGreaterThan(0)
    expect(cut.toSorted()).toEqual(whole.toSorted())
  })

  it.each(FONT_CUTS)('$file is a good deal lighter than the whole font', ({ file, source }) => {
    const whole = readFileSync(require.resolve(source)).byteLength

    expect(readFileSync(resolve(FONT_DIR, file)).byteLength).toBeLessThan(whole * 0.75)
  })
})
