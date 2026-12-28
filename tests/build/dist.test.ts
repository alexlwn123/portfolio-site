import { gzipSync } from 'node:zlib'

import { describe, expect, it } from 'vitest'

import { content } from '../../src/content'
import { PERSONAL_MAIL_DOMAINS } from '../../src/content/schema'
import { SECTIONS } from '../../src/features/cv/labels'
import { type NotedId, NOTED_IDS } from '../../src/features/lid/notes'
import { COVER_IDS, PILE_IDS, STICKER_IDS } from '../../src/features/lid/stickers'
import { SECTION_IDS } from '../../src/features/sections/sectionIds'
import {
  executableScripts,
  listDistFiles,
  ownScripts,
  readDistFile,
  readPage,
  VERCEL_ELEMENTS,
  vercelScripts,
} from './dist'
import { INDEXABLE_ROUTES, ROUTES } from './routes'

const SITE_ORIGIN = new URL(content.profile.site).origin
const HOME = '/'
const KILOBYTE = 1024
/**
 * The whole of the home page's script, gzipped, may weigh this much and no
 * more. Raised from 12 kB when the badge was given its own physics, and from
 * 16 kB when the page learnt to stick things down as they scroll into view.
 */
const SCRIPT_BUDGET_BYTES = 20 * KILOBYTE

describe('the built site', () => {
  it.each(ROUTES)('emits static HTML for every route: %s', async (route) => {
    const page = await readPage(route)
    const main = page.querySelector('main')

    expect(main, `${route} has a <main>`).not.toBeNull()
    expect(main?.textContent.trim()).not.toBe('')
  })

  it.each(ROUTES)('every route has exactly one h1: %s', async (route) => {
    const page = await readPage(route)

    expect(page.querySelectorAll('h1')).toHaveLength(1)
  })

  it.each(ROUTES)('declares its language, viewport and title: %s', async (route) => {
    const page = await readPage(route)
    const viewport = page.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? ''

    expect(page.documentElement.lang).toBe('en')
    expect(page.title.trim()).not.toBe('')
    expect(viewport).toContain('width=device-width')
    expect(viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale/i)
  })

  it.each(ROUTES)('hydrates nothing and has no inline styles: %s', async (route) => {
    const page = await readPage(route)

    expect(page.querySelectorAll('astro-island')).toHaveLength(0)
    expect(page.querySelectorAll('[style]')).toHaveLength(0)
    expect(page.querySelectorAll('style')).toHaveLength(0)
  })

  it.each(ROUTES)(
    'counts its visits and times them, from scripts on the site itself: %s',
    async (route) => {
      const page = await readPage(route)

      for (const element of VERCEL_ELEMENTS) {
        expect(page.querySelector(element)?.getAttribute('data-pathname'), element).toBeTruthy()
      }
      expect(vercelScripts(page)).toHaveLength(VERCEL_ELEMENTS.length)
      for (const script of vercelScripts(page)) {
        expect(script.getAttribute('src')).toMatch(/^\/_astro\/[^/]+\.js$/)
      }
    },
  )

  it.each(ROUTES.filter((route) => route !== HOME))(
    'runs no script but Vercel’s: %s',
    async (route) => {
      const page = await readPage(route)

      expect(ownScripts(page)).toHaveLength(0)
      expect(page.querySelectorAll('link[rel="modulepreload"]')).toHaveLength(0)
    },
  )

  it.each(ROUTES)('loads nothing from another host: %s', async (route) => {
    const page = await readPage(route)
    const loaded = [
      ...[...page.querySelectorAll('link[href]')]
        .filter((link) => link.getAttribute('rel') !== 'canonical')
        .map((link) => link.getAttribute('href')),
      ...[...page.querySelectorAll('[src]')].map((element) => element.getAttribute('src')),
    ]
    const css = [...page.querySelectorAll('style')].map((style) => style.textContent).join('\n')

    for (const url of loaded) {
      expect(url).toMatch(/^\/(?!\/)/)
    }
    expect(css).not.toMatch(/url\(\s*["']?(https?:)?\/\//)
    expect(css).not.toContain('@import')
  })
})

describe('/cv/', () => {
  it('/cv/ has no script tags but the JSON-LD data block and Vercel’s', async () => {
    const page = await readPage('/cv/')
    const scripts = [...page.querySelectorAll('script')]

    expect(executableScripts(page)).toEqual(vercelScripts(page))
    expect(scripts.map((script) => script.type)).toEqual([
      'application/ld+json',
      'module',
      'module',
    ])
  })

  it('has every section anchor', async () => {
    const page = await readPage('/cv/')
    const ids = [...page.querySelectorAll('main > section')].map((section) => section.id)

    expect(ids).toEqual(SECTIONS.map(({ id }) => id))
  })

  it('links back to the home page, and the home page links to it', async () => {
    const cv = await readPage('/cv/')
    const home = await readPage('/')

    expect(cv.querySelector('a[href="/"]')).not.toBeNull()
    expect(home.querySelector('a[href="/cv/"]')).not.toBeNull()
  })

  it('has a print stylesheet that writes out link addresses', async () => {
    const page = await readPage('/cv/')
    const stylesheets = await Promise.all(
      [...page.querySelectorAll('link[rel="stylesheet"]')].map((link) =>
        readDistFile((link.getAttribute('href') ?? '').replace(/^\//, '')),
      ),
    )
    const css = [
      ...stylesheets,
      ...[...page.querySelectorAll('style')].map((style) => style.textContent),
    ].join('\n')

    expect(css).toMatch(/@media print/)
    expect(css).toMatch(/attr\(href\)/)
  })
})

/** Every stylesheet the home page links to, as one. */
async function homeCss(): Promise<string> {
  const page = await readPage('/')
  const sheets = await Promise.all(
    [...page.querySelectorAll('link[rel="stylesheet"]')].map((link) =>
      readDistFile((link.getAttribute('href') ?? '').replace(/^\//, '')),
    ),
  )
  return sheets.join('\n')
}

describe('/', () => {
  it('places every sticker from a stylesheet, with the phone and wide layouts in container queries', async () => {
    const page = await readPage('/')
    const css = await homeCss()
    const ids = [...page.querySelectorAll('[data-sticker]')].map((sticker) =>
      sticker.getAttribute('data-sticker'),
    )

    expect(ids).toEqual(STICKER_IDS)
    for (const id of STICKER_IDS) {
      expect(css, id).toMatch(new RegExp(`\\[data-sticker="?${id}"?\\]\\{`))
    }
    expect(css).toMatch(/@container lid \((max-width:\s*560px|width\s*<=\s*560px)\)/)
    expect(css).toMatch(/@container lid \((min-width:\s*1100px|width\s*>=\s*1100px)\)/)
    expect(css).toMatch(/container:\s*lid\s*\/\s*inline-size/)
  })

  it('links to no part of the CV: each note leads to its own entry', async () => {
    const home = await readPage('/')
    const destinations: Record<NotedId, string> = {
      'latest-win': 'wins-stringer-safety',
      'ncr-win': 'wins-ncr-global-hackathon-2021',
      'last-pay-wins': 'projects-last-pay-wins',
      'arion-parking': 'projects-arion-parking',
      'clawthing-store': 'projects-clawthing-store',
      'pleb-fm': 'projects-pleb-fm',
    }

    expect(home.querySelectorAll('a[href^="/cv/#"]')).toHaveLength(0)
    expect(home.querySelectorAll('[data-note]')).toHaveLength(NOTED_IDS.length)
    for (const id of NOTED_IDS) {
      const links = home.querySelectorAll(`[data-sticker="${id}"] [data-note] a`)
      const link = [...links].at(-1)
      expect(link?.getAttribute('href'), id).toBe(`/#${destinations[id]}`)
      expect(home.getElementById(destinations[id]), id).not.toBeNull()
      expect(link?.textContent).toMatch(/^Full story/)
    }
    expect(home.querySelector('a[href^="#"]')).toBeNull()
  })

  it('marks the face of every sticker with a note, for the script that makes a press on it peel', async () => {
    const home = await readPage('/')
    const peelable = [...home.querySelectorAll('[data-peelable]')]

    expect(peelable.length).toBeGreaterThan(0)
    for (const sticker of peelable) {
      const faces = sticker.querySelectorAll('a[data-peel-face][href]')
      expect(faces, sticker.getAttribute('data-sticker') ?? '').toHaveLength(1)
      // In the page as built it is only a link: with no script it is followed.
      expect(faces[0]?.hasAttribute('role')).toBe(false)
    }
  })

  it('ends the hackathons he organized with an invitation that leads to the contact section', async () => {
    const home = await readPage('/')
    const invitation = home.querySelector('section#organized [data-invitation]')

    expect(invitation?.querySelectorAll('a')).toHaveLength(1)
    expect(invitation?.querySelector('a')?.getAttribute('href')).toBe('/#contact')
    expect(invitation?.textContent).toContain('Want to plan your own hackathon?')
    expect(home.getElementById('contact')).not.toBeNull()
  })

  it('links to every section of its own, and to none it does not have', async () => {
    const home = await readPage('/')
    const anchors = [...home.querySelectorAll('a[href^="/#"]')].map(
      (link) => link.getAttribute('href')?.split('#')[1] ?? '',
    )

    expect(anchors).toEqual(expect.arrayContaining(['top', 'pile', ...SECTION_IDS]))
    const ids = [...home.querySelectorAll('[id]')].map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const anchor of anchors) {
      expect(home.getElementById(anchor), anchor).not.toBeNull()
    }
    expect(home.getElementById('top')?.hasAttribute('data-lid')).toBe(true)
    expect(home.getElementById('pile')?.hasAttribute('data-lid-pile')).toBe(true)
  })

  it('pins a strap to the top with CSS alone, in a landmark of its own', async () => {
    const home = await readPage('/')
    const css = await homeCss()
    const landmarks = [...home.querySelectorAll('nav')].map((nav) => nav.getAttribute('aria-label'))
    const strap = home.querySelector('main > nav[data-pinned-strap]')

    expect(new Set(landmarks).size).toBe(landmarks.length)
    expect(strap?.previousElementSibling?.hasAttribute('data-lid')).toBe(true)
    expect(strap?.nextElementSibling?.id).toBe(SECTION_IDS[0])
    expect(css).toMatch(/position:\s*sticky/)
    expect(css).toMatch(/--pinned-height:/)
    expect(css).toMatch(/scroll-behavior:\s*smooth/)
  })

  it('marks whatever loops for ever, so that its script can rest it off the screen', async () => {
    const page = await readPage('/')
    const css = await homeCss()
    const selectors = [...css.matchAll(/([^{}]+)\{[^{}]*\binfinite\b[^{}]*\}/g)].map(
      ([, selector = '']) => selector.trim(),
    )
    const looping = selectors.flatMap((selector) => [...page.querySelectorAll(selector)])
    // The badge and its lanyard sway only until the script hangs them on their physics.
    const unmarked = looping
      .filter((element) => !element.matches('[data-sticker="badge"], [data-sticker="lanyard"]'))
      .filter((element) => element.closest('[data-loops]') === null)

    expect(looping.length).toBeGreaterThan(0)
    expect(unmarked.map(({ outerHTML }) => outerHTML.slice(0, 120))).toEqual([])
    expect(css).toMatch(/\[data-loops="?resting"?\][^{]*\{animation-play-state:paused!important/)
  })

  it('embeds nothing as a data: URI, in the page or in its stylesheets', async () => {
    const page = await readPage('/')

    expect(page.documentElement.outerHTML).not.toMatch(/data:(image|font|application)/)
    expect(await homeCss()).not.toMatch(/url\(\s*["']?data:/)
  })

  it('publishes the badge photo as AVIF and WebP, and keeps the original out of the build', async () => {
    const page = await readPage('/')
    const files = await listDistFiles()
    const candidates = [...page.querySelectorAll('picture source')].flatMap((source) =>
      (source.getAttribute('srcset') ?? '').split(', ').map((candidate) => candidate.split(' ')[0]),
    )

    expect(candidates.some((url) => url?.endsWith('.avif'))).toBe(true)
    expect(candidates.some((url) => url?.endsWith('.webp'))).toBe(true)
    for (const url of candidates) {
      expect(files).toContain((url ?? '').replace(/^\//, ''))
    }
    expect(files.filter((file) => file.endsWith('.png') && file.includes('alex-lewin'))).toEqual([])
    expect(page.querySelector('picture img')?.getAttribute('alt')).toMatch(/smiling/)
  })
})

describe('the home page’s script', () => {
  /** The path of every script a browser fetches for the home page: the entry and what it imports. */
  async function scriptsOf(page: Document): Promise<readonly string[]> {
    const entries = ownScripts(page).map((script) => script.getAttribute('src') ?? '')
    const follow = async (seen: readonly string[], path: string): Promise<readonly string[]> => {
      if (seen.includes(path)) {
        return seen
      }
      const source = await readDistFile(path.replace(/^\//, ''))
      const imported = [...source.matchAll(/(?:from|import)\s*["'](\.[^"']+)["']/g)].map(
        ([, specifier = '']) => new URL(specifier, `file://${path}`).pathname,
      )
      return imported.reduce<Promise<readonly string[]>>(
        async (soFar, next) => follow(await soFar, next),
        Promise.resolve([...seen, path]),
      )
    }
    return entries.reduce<Promise<readonly string[]>>(
      async (soFar, entry) => follow(await soFar, entry),
      Promise.resolve([]),
    )
  }

  it('is one module, served from the site itself, with nothing written into the page', async () => {
    const page = await readPage(HOME)
    const scripts = ownScripts(page)

    expect(scripts).toHaveLength(1)
    expect(scripts[0]?.getAttribute('type')).toBe('module')
    expect(scripts[0]?.getAttribute('src')).toMatch(/^\/_astro\/[^/]+\.js$/)
    expect(scripts[0]?.textContent).toBe('')
  })

  it(`weighs no more than ${String(SCRIPT_BUDGET_BYTES / KILOBYTE)} kB gzipped, everything it imports included`, async () => {
    const paths = await scriptsOf(await readPage(HOME))
    const sources = await Promise.all(paths.map((path) => readDistFile(path.replace(/^\//, ''))))
    const gzipped = sources.map((source) => gzipSync(source, { level: 9 }).byteLength)
    const total = gzipped.reduce((sum, bytes) => sum + bytes, 0)

    expect(paths.length).toBeGreaterThan(0)
    expect(total).toBeGreaterThan(KILOBYTE)
    expect(total).toBeLessThanOrEqual(SCRIPT_BUDGET_BYTES)
  })

  it('carries no framework: it is the lid’s own modules and nothing else', async () => {
    const paths = await scriptsOf(await readPage(HOME))
    const sources = await Promise.all(paths.map((path) => readDistFile(path.replace(/^\//, ''))))

    for (const source of sources) {
      expect(source).not.toMatch(/react|__SECRET_INTERNALS|astro-island|hydrat/i)
      expect(source).not.toMatch(/console\.(log|warn|error|info|debug)/)
      expect(source).not.toMatch(/https?:\/\//)
    }
  })

  it('ships the lid whole without it: every note and every button is in the markup', async () => {
    const page = await readPage(HOME)
    const notes = [...page.querySelectorAll('[data-note]')]
    const buttons = [...page.querySelectorAll('[data-lid] button')]

    expect(notes).toHaveLength(page.querySelectorAll('[data-peelable]').length)
    expect(notes.length).toBeGreaterThan(0)
    for (const note of notes) {
      expect(note.textContent.trim()).not.toBe('')
      expect(note.querySelector('a[href]')).not.toBeNull()
    }
    expect(buttons.length).toBeGreaterThan(notes.length)
    expect(buttons.every((button) => button.hasAttribute('hidden'))).toBe(true)
    expect(page.querySelector('[data-lid]')?.hasAttribute('data-enhanced')).toBe(false)
  })

  it('says in the note what the CV says: nothing is on the lid alone', async () => {
    const home = await readPage(HOME)
    const cv = (await readPage('/cv/')).querySelector('main')?.textContent ?? ''
    const lines = [...home.querySelectorAll('[data-note] p')].map((line) => line.textContent)

    expect(lines.length).toBeGreaterThan(0)
    for (const description of content.wins.flatMap((win) => win.description ?? [])) {
      expect(cv).toContain(description)
    }
    for (const line of lines.filter((text) => text.length > 60)) {
      expect(cv, line).toContain(line)
    }
  })
})

describe('the lid’s two parts', () => {
  it('opens on a cover that holds the name, the badge on its lanyard, the hello tag and the two ways on', async () => {
    const page = await readPage('/')
    const ids = [...page.querySelectorAll('[data-lid-cover] [data-sticker]')].map((sticker) =>
      sticker.getAttribute('data-sticker'),
    )

    expect(ids).toEqual(COVER_IDS)
    expect(page.querySelectorAll('[data-lid-cover] h1')).toHaveLength(1)
    expect(page.querySelectorAll('[data-lid-cover] button')).toHaveLength(0)
    expect(page.querySelector('[data-lid-cover] a[data-sticker="cue"]')?.getAttribute('href')).toBe(
      '/#pile',
    )
    expect(
      page.querySelector('[data-lid-cover] a[data-sticker="contact"]')?.getAttribute('href'),
    ).toBe('/#contact')
    expect(page.querySelector('section#contact')).not.toBeNull()
  })

  it('puts every other sticker in the pile, a region named by its own heading', async () => {
    const page = await readPage('/')
    const pile = page.querySelector('section[data-lid-pile]')
    const ids = [...(pile?.querySelectorAll('[data-sticker]') ?? [])].map((sticker) =>
      sticker.getAttribute('data-sticker'),
    )
    const title = pile?.querySelector('h2')

    expect(ids).toEqual(PILE_IDS)
    expect(pile?.getAttribute('aria-labelledby')).toBe(title?.id)
    expect(title?.textContent.trim()).toBe('At a glance')
    expect(pile?.firstElementChild).toBe(title)
  })

  it('heads the page in order: the name, the pile, then a heading to a section', async () => {
    const page = await readPage('/')
    const headings = [...page.querySelectorAll('h1, h2')]

    expect(headings.map(({ tagName }) => tagName)).toEqual([
      'H1',
      'H2',
      ...SECTION_IDS.map(() => 'H2'),
    ])
    expect(headings[1]?.closest('[data-lid-pile]')).not.toBeNull()
    expect(headings.slice(2).map((heading) => heading.closest('section')?.id)).toEqual(SECTION_IDS)
  })

  it('sizes the cover from the screen and the pile from the page, in the stylesheet', async () => {
    const css = await homeCss()

    // The build works the divisions out, so the unit is written as a share of the screen's height.
    expect(css).toMatch(/\[data-lid-cover\]\{[^}]*[\d.]+svh/)
    // The pile's unit is a share of the page's width that stops growing: 1728px over 110 to the em.
    expect(css).toMatch(/\[data-lid-pile\]\{[^}]*font-size:min\([\d.]+cqw,15\.70\d*px\)/)
    // On a laptop the pile grows wider for longer, and its columns stand by its middle and its edges.
    expect(css).toMatch(/\[data-lid-pile\]\{max-width:122\.2\d*em/)
    expect(css).toMatch(/\[data-sticker="?latest-win"?\]\{[^}]*left:calc\(50% - [\d.]+em\)/)
    expect(css).toMatch(/\[data-sticker="?organized-count"?\]\{[^}]*left:calc\(100% - [\d.]+em\)/)
    // One screen tall, with the older height for a browser that has no small viewport.
    expect(css).toMatch(/\{[^{}]*height:\s*100svh[^{}]*\}/)
    expect(css).toMatch(/@supports not \(height:\s*100svh\)\{[^}]*height:\s*100vh/)
    expect(css).toMatch(/@supports not \(height:\s*100svh\)\{\[data-lid-cover\]\{font-size:[^}]*vh/)
  })
})

describe('the additions to the lid', () => {
  it('prints the publication number of every filing on the compliance label, from the content', async () => {
    const page = await readPage('/')
    const label = page.querySelector('a[data-sticker="patents"]')

    expect(label?.getAttribute('href')).toBe('/#patents')
    expect(content.patents).toHaveLength(4)
    for (const patent of content.patents) {
      expect(label?.textContent, patent.number.serial).toContain(patent.number.serial)
    }
    expect(label?.textContent).toMatch(/^U\.S\. PATENT FILINGS /)
  })

  it('has five ribbons, the hackathons one with two pins, and a way to every section but contact', async () => {
    const page = await readPage('/')
    const nav = page.querySelector('nav[aria-label="Sections"]')
    const links = [...(nav?.querySelectorAll('a') ?? [])]

    expect(nav?.querySelectorAll(':scope > ul > li')).toHaveLength(5)
    expect([...(nav?.querySelectorAll('[data-ribbon]') ?? [])].map((r) => r.textContent)).toEqual([
      'ENGINEER',
      'HACKATHONS',
      'BUILDER',
      'SPEAKER',
      'INVENTOR',
    ])
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/#work',
      '/#wins',
      '/#organized',
      '/#projects',
      '/#talks',
      '/#patents',
    ])
    expect(
      [...(nav?.querySelectorAll('a[data-pin]') ?? [])].map((pin) => pin.getAttribute('href')),
    ).toEqual(['/#wins', '/#organized'])
    expect(links[0]?.textContent).toBe('ENGINEER')
    expect(links.at(-1)?.textContent).toBe('INVENTOR')
  })

  it('sticks an asset tag on the lid for every employer in the record', async () => {
    const page = await readPage('/')
    const tags = [...page.querySelectorAll('ul[aria-label="Where I have worked"] a')]

    expect(tags.map((tag) => tag.getAttribute('href'))).toEqual(
      content.experience.map(({ id }) => `/#work-${id}`),
    )
    for (const [index, job] of content.experience.entries()) {
      expect(tags[index]?.textContent, job.id).toContain(job.organization)
      expect(tags[index]?.textContent.includes(String(job.start?.year)), job.id).toBe(
        job.start !== null,
      )
    }
  })

  it('describes the whole career in its meta description', async () => {
    const page = await readPage('/')
    const description =
      page.querySelector('meta[name="description"]')?.getAttribute('content') ?? ''

    for (const { organization } of content.experience) {
      expect(description).toContain(organization)
    }
    expect(description).toContain('named inventor on 4 patent filings')
    expect(description).toContain('9 hackathon wins')
  })

  it('links the NCR medal to the wins, named in words', async () => {
    const page = await readPage('/')
    const medal = page.querySelector('[data-sticker="ncr-win"] a')

    expect(medal?.getAttribute('href')).toBe('/#wins-ncr-global-hackathon-2021')
    expect(medal?.getAttribute('aria-label')).toBe(
      '1st of 300+ teams, NCR Global Hackathon 2021, team Eth Heads',
    )
  })

  it('shows nine wins wherever the lid counts them', async () => {
    const page = await readPage('/')
    const text = page.querySelector('main')?.textContent ?? ''

    expect(text).toContain('9×')
    expect(text).toContain('×9')
    expect(page.querySelector('a[aria-label="9 hackathon wins"]')).not.toBeNull()
  })
})

describe('metadata', () => {
  it.each(INDEXABLE_ROUTES)('gives %s a canonical URL and valid Person JSON-LD', async (route) => {
    const page = await readPage(route)
    const canonical = page.querySelector('link[rel="canonical"]')?.getAttribute('href')
    const jsonLd = page.querySelector('script[type="application/ld+json"]')?.textContent ?? ''
    const person = JSON.parse(jsonLd) as Record<string, unknown>

    expect(canonical).toBe(`${SITE_ORIGIN}${route}`)
    expect(person['@type']).toBe('Person')
    expect(person.name).toBe(content.profile.name)
    expect(jsonLd).not.toContain('<')
  })

  it('keeps the 404 page out of search results', async () => {
    const page = await readPage('/404.html')

    expect(page.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex')
    expect(page.querySelector('link[rel="canonical"]')).toBeNull()
  })

  it('ships the social image and every icon the pages point at', async () => {
    const files = await listDistFiles()
    const page = await readPage('/')
    const image = page.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? ''
    const icons = [...page.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')].map(
      (link) => (link.getAttribute('href') ?? '').replace(/^\//, ''),
    )

    expect(image.startsWith(`${SITE_ORIGIN}/`)).toBe(true)
    expect(files).toContain(image.slice(SITE_ORIGIN.length + 1))
    expect(icons.length).toBeGreaterThan(0)
    for (const icon of icons) {
      expect(files).toContain(icon)
    }
  })

  it('ships a web manifest named after him, with icons that exist', async () => {
    const files = await listDistFiles()
    const manifest = JSON.parse(await readDistFile('site.webmanifest')) as {
      name: string
      short_name: string
      icons: readonly { src: string }[]
    }

    expect(manifest.name).toBe(content.profile.name)
    expect(manifest.short_name.length).toBeLessThanOrEqual(manifest.name.length)
    for (const icon of manifest.icons) {
      expect(files).toContain(icon.src.replace(/^\//, ''))
    }
  })
})

describe('what must not ship', () => {
  it('keeps zod out of every browser bundle', async () => {
    const scripts = (await listDistFiles()).filter((file) => /\.(js|mjs)$/.test(file))
    const sources = await Promise.all(scripts.map((file) => readDistFile(file)))

    for (const source of sources) {
      expect(source).not.toMatch(/ZodError|zod/i)
      expect(source).not.toContain(content.profile.email)
    }
  })

  it('publishes the work email and no personal mailbox', async () => {
    const pages = await Promise.all(ROUTES.map((route) => readPage(route)))
    const mailtos = pages.flatMap((page) =>
      [...page.querySelectorAll('a[href^="mailto:"]')].map((link) => link.getAttribute('href')),
    )
    const text = pages.map((page) => page.documentElement.outerHTML.toLowerCase()).join('\n')

    expect(mailtos.length).toBeGreaterThan(0)
    expect(new Set(mailtos)).toEqual(new Set([`mailto:${content.profile.email}`]))
    for (const domain of PERSONAL_MAIL_DOMAINS) {
      expect(text).not.toContain(`@${domain}`)
    }
  })
})
