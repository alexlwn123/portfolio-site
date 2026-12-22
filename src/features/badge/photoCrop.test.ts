import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  ARTBOARDS,
  COVERS,
  PHONE_MAX_WIDTH_PX,
  UNITS_PER_EM,
  WIDE_MIN_WIDTH_PX,
} from '../lid/placement/artboards'
import { BADGE_CROP, PHOTO_CUT, PHOTO_SCALES, PHOTO_SIZES, photoPlacement } from './photoCrop'

const FRAME_WIDTH_EM = 21.5

const css = readFileSync(resolve(import.meta.dirname, 'BadgePhoto.module.css'), 'utf8')
const ASSETS = resolve(import.meta.dirname, '../../assets')

/** The size a PNG says it is, in its first chunk. */
function pngSize(name: string): { readonly width: number; readonly height: number } {
  const file = readFileSync(resolve(ASSETS, name))
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) }
}

describe('the badge photo’s crop', () => {
  it('keeps the frame’s own shape: 1 to 0.72', () => {
    expect(BADGE_CROP.height / BADGE_CROP.width).toBeCloseTo(0.72)
  })

  it('is cut from inside the portrait, and holds all the frame shows with little to spare', () => {
    const portrait = pngSize('alex-lewin.png')
    const right = PHOTO_CUT.x + PHOTO_CUT.width
    const bottom = PHOTO_CUT.y + PHOTO_CUT.height

    expect(PHOTO_CUT.x).toBeLessThan(BADGE_CROP.x)
    expect(PHOTO_CUT.y).toBeLessThan(BADGE_CROP.y)
    expect(right).toBeGreaterThanOrEqual(BADGE_CROP.x + BADGE_CROP.width)
    expect(bottom).toBeGreaterThan(BADGE_CROP.y + BADGE_CROP.height)
    expect(right).toBeLessThanOrEqual(portrait.width)
    expect(bottom).toBeLessThanOrEqual(portrait.height)
    expect(PHOTO_CUT.width * PHOTO_CUT.height).toBeLessThan(
      BADGE_CROP.width * BADGE_CROP.height * 1.05,
    )
  })

  it('is the file the page hands to the pipeline, and comes out whole at every scale', () => {
    const { width, height } = PHOTO_CUT

    expect(pngSize('alex-lewin-badge.png')).toEqual({ width, height })
    for (const scale of PHOTO_SCALES) {
      expect(Number.isInteger(width * scale)).toBe(true)
      expect(Number.isInteger(height * scale)).toBe(true)
    }
  })

  it('sets the cut behind the frame by the amounts the stylesheet uses', () => {
    const { left, top, width } = photoPlacement(PHOTO_CUT, BADGE_CROP)

    expect({ left, top, width }).toEqual({ left: '-0.95%', top: '-1.06%', width: '100.95%' })
    expect(css).toContain(`left: ${left};`)
    expect(css).toContain(`top: ${top};`)
    expect(css).toContain(`width: ${width};`)
  })

  it('tells the browser how wide the photo is drawn on each artboard', () => {
    const share = (artboard: { width: number }): number =>
      Math.ceil((FRAME_WIDTH_EM * UNITS_PER_EM * 100) / artboard.width)

    // The badge is on the cover, whose unit stops growing at a cap of its own.
    const capped = Math.ceil(COVERS.wide.capPx * FRAME_WIDTH_EM)

    expect(PHOTO_SIZES).toBe(
      `(max-width: ${String(PHONE_MAX_WIDTH_PX)}px) ${String(share(ARTBOARDS.phone))}vw, ` +
        `(max-width: ${String(WIDE_MIN_WIDTH_PX - 1)}px) ${String(share(ARTBOARDS.desktop))}vw, ` +
        `min(${String(share(ARTBOARDS.wide))}vw, ${String(capped)}px)`,
    )
  })
})
