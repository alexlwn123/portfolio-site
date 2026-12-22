import { describe, expect, it, vi } from 'vitest'

import { type PhotoTransform, resolveBadgePhoto } from './photoSources'

const PHOTO = { width: 424, height: 308, name: 'alex-lewin-badge' }

function fakePipeline() {
  return vi.fn(({ src, width, height, format }: PhotoTransform<typeof PHOTO>) =>
    Promise.resolve({ src: `/_astro/${src.name}.${String(width)}x${String(height)}.${format}` }),
  )
}

describe('resolveBadgePhoto', () => {
  it('asks the pipeline for the photo in AVIF and WebP at three widths', async () => {
    const pipeline = fakePipeline()

    await resolveBadgePhoto(pipeline, PHOTO)

    const requests = pipeline.mock.calls.map(([options]) => options)
    expect(new Set(requests.map(({ width, format }) => `${String(width)} ${format}`)).size).toBe(6)
    expect(new Set(requests.map(({ format }) => format))).toEqual(new Set(['avif', 'webp']))
    expect(new Set(requests.map(({ width }) => width))).toEqual(new Set([212, 318, 424]))
    for (const request of requests) {
      expect(request).toMatchObject({ src: PHOTO })
      expect(request.quality).toBeGreaterThan(0)
      expect(request.quality).toBeLessThan(80)
      expect(request.height / request.width).toBeCloseTo(PHOTO.height / PHOTO.width)
    }
  })

  it('never asks for more pixels than the photo has', async () => {
    const pipeline = fakePipeline()

    await resolveBadgePhoto(pipeline, PHOTO)

    for (const [{ width, height }] of pipeline.mock.calls) {
      expect(width).toBeLessThanOrEqual(PHOTO.width)
      expect(height).toBeLessThanOrEqual(PHOTO.height)
    }
  })

  it('returns a source set per format, AVIF first, with the WebP as the fallback', async () => {
    const photo = await resolveBadgePhoto(fakePipeline(), PHOTO)

    expect(photo.sources).toEqual([
      {
        type: 'image/avif',
        srcSet:
          '/_astro/alex-lewin-badge.212x154.avif 212w, /_astro/alex-lewin-badge.318x231.avif 318w, /_astro/alex-lewin-badge.424x308.avif 424w',
      },
      {
        type: 'image/webp',
        srcSet:
          '/_astro/alex-lewin-badge.212x154.webp 212w, /_astro/alex-lewin-badge.318x231.webp 318w, /_astro/alex-lewin-badge.424x308.webp 424w',
      },
    ])
    expect(photo.src).toBe('/_astro/alex-lewin-badge.424x308.webp')
  })

  it('reports the photo’s own size and how wide it is drawn', async () => {
    const photo = await resolveBadgePhoto(fakePipeline(), PHOTO)

    expect(photo).toMatchObject({ width: 424, height: 308 })
    expect(photo.sizes).toContain('vw')
  })

  it('carries no image data itself: only addresses from the pipeline', async () => {
    const photo = await resolveBadgePhoto(fakePipeline(), PHOTO)

    expect(JSON.stringify(photo)).not.toContain('data:')
  })
})
