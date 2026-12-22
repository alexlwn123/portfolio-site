import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

import subsetFont from 'subset-font'

/*
 * The fonts come from their packages with every Latin letter in them, and the
 * site is written in English. So two of them are cut down to the characters
 * below, and fonts.css puts the cut font in front of the whole one: a page
 * that uses nothing else fetches the cut font alone, and one that prints a
 * character left out here still finds it in the whole font, which it then
 * fetches too.
 *
 * Permanent Marker is served whole. It spaces its letters by the old kern
 * table, which the subsetter leaves out, and without it the handwriting on
 * the lid sets wider and wraps elsewhere.
 *
 * `pnpm fonts` writes the cut fonts into src/design/fonts/. Nothing here is
 * part of the site: only that script and the tests import it.
 */

const FIRST_PRINTABLE = 0x20
const LAST_PRINTABLE = 0x7e
const KEYBOARD = String.fromCodePoint(
  ...Array.from(
    { length: LAST_PRINTABLE - FIRST_PRINTABLE + 1 },
    (_, index) => FIRST_PRINTABLE + index,
  ),
)
const NO_BREAK_SPACE = '\u00a0'
/** The letters of Florianópolis and Türkiye, in both cases. */
const ACCENTED = 'ÓÜóü'
const TYPOGRAPHIC = '·×–—‘’“”…'

/** Every character the cut fonts hold. A page that prints another fails its build test. */
export const SUBSET_CHARACTERS = `${KEYBOARD}${NO_BREAK_SPACE}${ACCENTED}${TYPOGRAPHIC}`

export interface FontCut {
  /** The cut font, in FONT_DIR. */
  readonly file: string
  /** The whole font, in its package. */
  readonly source: string
  /** The package's stylesheet that declares the whole font. */
  readonly sheet: string
}

export const FONT_CUTS: readonly FontCut[] = Object.freeze([
  {
    file: 'bricolage-grotesque.woff2',
    source:
      '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2',
    sheet: '@fontsource-variable/bricolage-grotesque/standard.css',
  },
  {
    file: 'bowlby-one.woff2',
    source: '@fontsource/bowlby-one/files/bowlby-one-latin-400-normal.woff2',
    sheet: '@fontsource/bowlby-one/latin-400.css',
  },
])

export const FONT_DIR = resolve(import.meta.dirname, 'fonts')

/** The name-table records that say whose the font is and how it is licensed. */
const CREDITS = [0, 7, 8, 9, 10, 11, 12, 13, 14]

const HEXADECIMAL = 16

/** Consecutive code points, as [first, last] pairs. */
function runsOf(codePoints: readonly number[]): readonly (readonly [number, number])[] {
  return codePoints.reduce<readonly (readonly [number, number])[]>((runs, code) => {
    const last = runs.at(-1)
    return last?.[1] === code - 1
      ? [...runs.slice(0, -1), [last[0], code]]
      : [...runs, [code, code]]
  }, [])
}

/** Characters as the value of a unicode-range descriptor. */
export function unicodeRange(characters: string): string {
  const codePoints = Array.from(characters, (character) => character.codePointAt(0) ?? 0).toSorted(
    (first, second) => first - second,
  )
  const hex = (code: number): string => code.toString(HEXADECIMAL).toUpperCase()

  return runsOf(codePoints)
    .map(([first, last]) => (first === last ? `U+${hex(first)}` : `U+${hex(first)}-${hex(last)}`))
    .join(', ')
}

/** Cuts one font down, keeping its axes, its kerning and its credits. */
export async function cutFont({ source }: Pick<FontCut, 'source'>): Promise<Buffer> {
  const whole = await readFile(createRequire(import.meta.url).resolve(source))
  return subsetFont(whole, SUBSET_CHARACTERS, {
    targetFormat: 'woff2',
    preserveNameIds: CREDITS,
    notdefOutline: true,
  })
}
