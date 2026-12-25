import { expect, type Page, test } from '@playwright/test'

/*
 * What loops for ever: the cue's arrow, the jukebox's bars, the cursor, the
 * hand and the "on air" sign. One that nobody can see would still keep the
 * browser drawing sixty frames a second, so it rests until it is near the
 * screen again. See src/features/lid/enhance/loopsDom.ts.
 */

const LAPTOP = { width: 1280, height: 900 } as const
/** How far outside the screen a loop may still run: the script's own margin, and a little. */
const NEAR_PX = 100

interface Loop {
  readonly name: string
  readonly state: AnimationPlayState
  /** Some of it is on the screen. */
  readonly seen: boolean
  /** It is on the screen or close to it. */
  readonly near: boolean
  readonly timeMs: number
}

async function openHome(page: Page): Promise<void> {
  await page.setViewportSize(LAPTOP)
  await page.goto('/')
  await page.locator('[data-lid][data-enhanced]').waitFor()
}

/** Every animation without an end on the page: whether it runs, and whether it could be seen. */
async function loops(page: Page): Promise<readonly Loop[]> {
  return page.evaluate((margin) => {
    const endless = document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().iterations === Infinity)
    return endless.map((animation) => {
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null
      const holder = target?.closest('[data-loops]') ?? target
      const { top, bottom } = holder?.getBoundingClientRect() ?? new DOMRect()
      return {
        name: animation instanceof CSSAnimation ? animation.animationName : '',
        state: animation.playState,
        seen: bottom > 0 && top < window.innerHeight,
        near: bottom > -margin && top < window.innerHeight + margin,
        timeMs: Number(animation.currentTime),
      }
    })
  }, NEAR_PX)
}

/** The loops that are doing the wrong thing: running where nobody sees them, or resting in view. */
async function wrong(page: Page): Promise<readonly Loop[]> {
  return (await loops(page)).filter(({ state, seen, near }) => (state === 'running' ? !near : seen))
}

test('a loop runs while it is on the screen, and rests once it is well off it', async ({
  page,
}) => {
  await openHome(page)
  await expect.poll(() => wrong(page)).toEqual([])
  const states = new Set((await loops(page)).map(({ state }) => state))
  expect(states).toEqual(new Set(['running', 'paused']))

  for (const id of ['pile', 'projects', 'organized', 'talks', 'contact']) {
    await page.locator(`#${id}`).evaluate((section) => {
      section.scrollIntoView({ behavior: 'instant' })
    })
    await expect.poll(() => wrong(page), { message: id }).toEqual([])
  }
})

test('a loop that is scrolled to goes on from where it stopped', async ({ page }) => {
  await openHome(page)
  const sign = async (): Promise<Loop | undefined> =>
    (await loops(page)).find(({ name }) => name.startsWith('hum'))
  await expect.poll(async () => (await sign())?.state).toBe('paused')
  const rested = (await sign())?.timeMs ?? Number.NaN

  await page.waitForTimeout(500)
  expect((await sign())?.timeMs).toBe(rested)

  await page.locator('#talks').evaluate((section) => {
    section.scrollIntoView({ behavior: 'instant' })
  })
  await expect.poll(async () => (await sign())?.state).toBe('running')
  await expect.poll(async () => (await sign())?.timeMs ?? 0).toBeGreaterThan(rested)
})

test('the sparks on the name rest too, once somebody has scrolled past them', async ({ page }) => {
  await openHome(page)
  // Asked of the style and not of the animations, which are gone once they have played.
  const sparks = (): Promise<readonly string[]> =>
    page.locator('h1 [data-loops] path').evaluateAll((paths) =>
      paths
        .map((path) => getComputedStyle(path))
        .filter(({ animationName }) => animationName.includes('twinkle'))
        .map(({ animationPlayState }) => animationPlayState.split(', ')[0] ?? ''),
    )
  expect(await sparks()).toEqual(['running', 'running', 'running'])

  await page.evaluate(() => {
    window.scrollTo(0, window.innerHeight * 3)
  })

  await expect.poll(sparks).toEqual(['paused', 'paused', 'paused'])
})

test.describe('without the script', () => {
  test.use({ javaScriptEnabled: false })

  test('nothing is marked as resting, so everything that loops does', async ({ page }) => {
    await page.goto('/')

    expect(await page.locator('[data-loops]').count()).toBeGreaterThan(0)
    await expect(page.locator('[data-loops="resting"]')).toHaveCount(0)
  })
})
