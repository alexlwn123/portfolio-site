import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { FONT_CUTS, SUBSET_CHARACTERS } from '../../src/design/fontSubset'
import { executableScripts, listDistFiles, readDistFile, readPage } from './dist'
import { ROUTES } from './routes'

/* What a visit costs: what is sent, and what a browser may keep. */

const ROOT = resolve(import.meta.dirname, '../..')

interface VercelConfig {
  readonly headers: readonly {
    readonly source: string
    readonly headers: readonly { readonly key: string; readonly value: string }[]
  }[]
}

/** What lays text out in the markup and is not printed. A wider or thinner space is. */
const LAYOUT = /[ \t\r\n]/

/** What a page prints, but for the emoji, which come from the reader's own fonts. */
async function lettering(route: string): Promise<readonly string[]> {
  const page = await readPage(route)
  for (const data of page.querySelectorAll('script, style')) {
    data.remove()
  }
  return Array.from(page.body.textContent).filter(
    (character) => !LAYOUT.test(character) && !/\p{Emoji_Presentation}/u.test(character),
  )
}

describe('the fonts', () => {
  it.each(ROUTES)(
    'hold every character printed, so no whole font is fetched: %s',
    async (route) => {
      const missing = [...new Set(await lettering(route))].filter(
        (character) => !SUBSET_CHARACTERS.includes(character),
      )

      expect(missing, 'add these to SUBSET_CHARACTERS and run `pnpm fonts`').toEqual([])
    },
  )

  it('declare each cut font after the whole one, which is what puts it first', async () => {
    const page = await readPage('/')
    const links = [...page.querySelectorAll('link[rel="stylesheet"]')]
    const css = (
      await Promise.all(
        links.map((link) => readDistFile((link.getAttribute('href') ?? '').replace(/^\//, ''))),
      )
    ).join('\n')

    for (const { file, source } of FONT_CUTS) {
      const cut = css.indexOf(`/_astro/${file.replace('.woff2', '')}.`)
      const whole = css.indexOf(
        `/_astro/${(source.split('/').at(-1) ?? '').replace('.woff2', '')}.`,
      )
      expect(whole, source).toBeGreaterThan(-1)
      expect(cut, file).toBeGreaterThan(whole)
    }
  })
})

describe('what is published', () => {
  it('has no script that no page asks for', async () => {
    const pages = await Promise.all(ROUTES.map(readPage))
    const asked = pages.flatMap((page) =>
      executableScripts(page).map((script) =>
        (script.getAttribute('src') ?? '').replace(/^\//, ''),
      ),
    )

    expect((await listDistFiles()).filter((file) => file.endsWith('.js'))).toEqual(
      [...new Set(asked)].toSorted(),
    )
  })

  it('may be kept for a year where its address changes with its content, and only there', async () => {
    const { headers } = JSON.parse(
      await readFile(resolve(ROOT, 'vercel.json'), 'utf8'),
    ) as VercelConfig
    const files = await listDistFiles()
    const hashed = files.filter((file) => file.startsWith('_astro/'))

    expect(headers).toEqual([
      {
        source: '/_astro/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ])
    expect(hashed.length).toBeGreaterThan(0)
    for (const file of hashed) {
      expect(file).toMatch(/\.[\w-]{8}(_\w+)?\.\w+$/)
    }
  })
})
