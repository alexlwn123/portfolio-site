import { expect, type Page, test } from '@playwright/test'

/*
 * What keeps the page smooth while it scrolls. None of it can be seen in a
 * picture, and all of it is easy to undo by accident: a shadow that is drawn
 * from an outline where a box would do, a surface as large as the screen that
 * is painted twice, a light that moves while the page does.
 */

/** How far the page is scrolled in each test that scrolls it, and in how many steps. */
const FAR_PX = 6000
const STEPS = 60
/** Longer than the script waits for a scroll to be over, and for the shadows to have eased. */
const AT_REST_MS = 600
/** The navy of the shadow every sticker casts, as a browser gives it back. */
const CAST_SHADOW = 'rgba(9, 6, 60, 0.38)'

async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('[data-lid][data-enhanced]').waitFor()
  await page.evaluate(() => document.fonts.ready)
}

/** Scrolls down a frame at a time, as a wheel does, with no pointer over anything. */
async function scrollDown(page: Page): Promise<void> {
  await page.evaluate(
    async ({ far, steps }) => {
      for (const step of Array.from({ length: steps }, (_, index) => index + 1)) {
        window.scrollTo(0, (far / steps) * step)
        await new Promise((done) => requestAnimationFrame(done))
      }
    },
    { far: FAR_PX, steps: STEPS },
  )
}

test('every sticker casts one shadow, drawn from its outline or from the plain box it is', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)

  const casts = await page
    .locator('[data-sticker][data-grab], [data-stuck]')
    .evaluateAll((all, navy) => {
      const isCaster = (part: Element, pseudo: string | null): boolean =>
        getComputedStyle(part, pseudo).boxShadow.includes(navy)
      return all
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => {
          const outline = getComputedStyle(element).filter.includes('drop-shadow') ? 1 : 0
          // What is drawn on this sticker, and not on another that is stuck to it.
          const parts = [element, ...element.querySelectorAll('*')].filter(
            (part) => part.closest('[data-sticker], [data-stuck]') === element,
          )
          const boxes = parts.flatMap((part) =>
            [null, '::before'].filter((pseudo) => isCaster(part, pseudo)),
          )
          return { name: element.textContent.slice(0, 40), shadows: outline + boxes.length }
        })
    }, CAST_SHADOW)

  expect(casts.length).toBeGreaterThan(100)
  expect(casts.filter(({ shadows }) => shadows !== 1)).toEqual([])
})

test('nothing as large as the screen is drawn through a filter', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)

  const large = await page.locator('body *').evaluateAll((all) =>
    all
      .filter((element) => getComputedStyle(element).filter !== 'none')
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width * box.height > (window.innerWidth * window.innerHeight) / 2)
      .map(
        ({ element, box }) => `${element.tagName} ${String(box.width)} by ${String(box.height)}`,
      ),
  )

  expect(large).toEqual([])
})

/*
 * A gradient fills its box once, whether it repeats or not. But when the box
 * is a hair over a whole number of pixels high, Chrome draws one that repeats
 * as a tile the size of the box, and draws that again for each piece of the
 * screen. On the lid it was seven times the work of opening the page.
 */
test('a gradient spread over a large surface never repeats', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)

  const repeating = await page.locator('body *').evaluateAll((all) => {
    const quarter = (window.innerWidth * window.innerHeight) / 4
    // What each layer is, from the top: the address of a picture may hold words of its own.
    const kinds = (images: string): string[] =>
      images.replaceAll(/url\("[^"]*"\)/g, 'url').match(/gradient|url|none/g) ?? []
    return all
      .filter((element) => {
        const { width, height } = element.getBoundingClientRect()
        return width * height > quarter
      })
      .filter((element) => {
        const { backgroundImage, backgroundSize, backgroundRepeat } = getComputedStyle(element)
        const sizes = backgroundSize.split(', ')
        const repeats = backgroundRepeat.split(', ')
        return kinds(backgroundImage).some(
          (kind, index) =>
            kind === 'gradient' &&
            sizes[index % sizes.length] === 'auto' &&
            repeats[index % repeats.length] !== 'no-repeat',
        )
      })
      .map((element) => `${element.tagName} ${element.getAttribute('class') ?? ''}`)
  })

  expect(repeating).toEqual([])
})

test('a surface that would fill the screen is never held back to land', async ({ page }) => {
  await open(page)
  await expect(page.locator('[data-stuck][data-land]').first()).toBeAttached()

  for (const surface of [
    '[data-section="talks"] article > [data-stuck]',
    '[data-stuck]:has(> [data-plate])',
  ]) {
    await expect(page.locator(surface).first()).toBeAttached()
    await expect(page.locator(surface).first()).not.toHaveAttribute('data-land')
  }
})

test('a scroll moves no light and tidies nothing up until it is over', async ({ page }) => {
  await open(page)
  await page.waitForTimeout(AT_REST_MS)
  await page.evaluate(() => {
    const seen = { lit: 0, tidied: 0, eased: 0 }
    const scrolled = { at: -Infinity }
    addEventListener('scroll', () => {
      scrolled.at = performance.now()
    })
    // Within this long of the last step the page is still scrolling, by the script's own rule.
    const moving = (): boolean => performance.now() - scrolled.at < 100
    new MutationObserver((changes) => {
      for (const { target, attributeName, oldValue } of changes) {
        if (!moving() || !(target instanceof HTMLElement)) {
          continue
        }
        const lamp = `--lx: ${target.style.getPropertyValue('--lx')};`
        const lit = attributeName === 'style' && target.style.getPropertyValue('--lx') !== ''
        seen.lit += lit && oldValue?.includes(lamp) !== true ? 1 : 0
        seen.tidied += attributeName === 'data-land' && !target.hasAttribute('data-land') ? 1 : 0
      }
    }).observe(document.body, {
      subtree: true,
      attributeFilter: ['style', 'data-land'],
      attributeOldValue: true,
    })
    addEventListener('transitionrun', ({ propertyName }) => {
      seen.eased += moving() && ['filter', 'box-shadow'].includes(propertyName) ? 1 : 0
    })
    Object.assign(window, { seenScrolling: seen })
  })

  await scrollDown(page)
  const seen = await page.evaluate(
    () => (window as unknown as { seenScrolling: Record<string, number> }).seenScrolling,
  )
  expect(seen).toEqual({ lit: 0, tidied: 0, eased: 0 })

  // And then it is all put right: whatever is in view has landed and is part of the page again.
  await page.waitForTimeout(AT_REST_MS)
  await expect(page.locator('[data-land="slap"], [data-land="press"]')).toHaveCount(0)
})

test('the badge swings as one picture: its card is drawn again only as its shadow steps', async ({
  page,
}) => {
  await open(page)
  const badge = page.locator('[data-sticker="badge"]')
  await expect(badge).not.toHaveAttribute('data-hang-moving')
  const card = await page.locator('[data-badge-card]').boundingBox()
  const middle = { x: (card?.x ?? 0) + (card?.width ?? 0) / 2, y: (card?.y ?? 0) + 100 }
  await page.mouse.move(middle.x, middle.y)
  await page.mouse.down()
  await page.mouse.move(middle.x - 120, middle.y + 60, { steps: 6 })
  await page.mouse.up()
  await expect(badge).toHaveAttribute('data-hang-moving', '')

  const seen = await page.evaluate(async (frames) => {
    const part = (selector: string): Element => {
      const found = document.querySelector(selector)
      if (!found) {
        throw new Error(`${selector} is on the page`)
      }
      return found
    }
    const layered = ['[data-badge-card]', '[data-sticker="lanyard"]', '[data-glare]'].map(
      (selector) => getComputedStyle(part(selector)).willChange,
    )
    const shades = new Set<string>()
    for (let frame = 0; frame < frames; frame += 1) {
      shades.add((part('[data-sticker="badge"]') as HTMLElement).style.getPropertyValue('--shade'))
      await new Promise((done) => requestAnimationFrame(done))
    }
    return { layered, shades: [...shades].filter((shade) => shade !== '') }
  }, STEPS)

  expect(seen.layered).toEqual(['transform', 'transform', 'transform'])
  // From lying against the lid to in the hand, in eighths.
  expect(seen.shades.filter((shade) => !Number.isInteger(Number(shade) * 8))).toEqual([])
  expect(seen.shades.length).toBeGreaterThan(0)
})
