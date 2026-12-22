/*
 * Which part of the portrait the badge shows, and how it gets there.
 *
 * The approved mockup carried a 300px square cut from src/assets/alex-lewin.png
 * (420 source pixels square, from x 265, y 300) and showed the band of it from
 * 18% down. BADGE_CROP is that band in the portrait's pixels.
 *
 * Astro's image pipeline cannot cut out an arbitrary rectangle, so the cut was
 * made once, by hand and without loss: src/assets/alex-lewin-badge.png is
 * PHOTO_CUT of the portrait. It is the band with a few pixels to spare all
 * round, and each side divides by four, so every published scale is exact. The
 * stylesheet sets it behind the photo's frame (see BadgePhoto.module.css).
 */

export interface Size {
  readonly width: number
  readonly height: number
}

export interface Region extends Size {
  readonly x: number
  readonly y: number
}

export const BADGE_CROP: Region = Object.freeze({ x: 265, y: 321.2, width: 420, height: 302.4 })

/** What src/assets/alex-lewin-badge.png is of the portrait. */
export const PHOTO_CUT: Region = Object.freeze({ x: 261, y: 318, width: 424, height: 308 })

/** The scales the cut is published at. The largest is the portrait's own resolution. */
export const PHOTO_SCALES: readonly number[] = Object.freeze([0.5, 0.75, 1])

/**
 * The photo's frame is 21.5em wide, of the cover's unit: at most 56% of a
 * phone's width, 30% of a tablet's, 20% of a laptop's, and 310px once the
 * cover's unit stops growing. A short screen draws it smaller, never larger.
 */
export const PHOTO_SIZES = '(max-width: 560px) 56vw, (max-width: 1099px) 30vw, min(20vw, 310px)'

const PERCENT = 100
const PERCENT_DECIMALS = 2

function percent(ratio: number): string {
  return `${String(Number((ratio * PERCENT).toFixed(PERCENT_DECIMALS)))}%`
}

/** Where a cut of the portrait sits behind a frame the size of the crop, as CSS percentages. */
export function photoPlacement(
  cut: Region,
  crop: Region,
): { readonly left: string; readonly top: string; readonly width: string } {
  return {
    left: percent((cut.x - crop.x) / crop.width),
    top: percent((cut.y - crop.y) / crop.height),
    width: percent(cut.width / crop.width),
  }
}
