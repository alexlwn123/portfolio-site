import { createElement, type ReactElement, type ReactNode } from 'react'

import { cx } from '../../lib/classNames'
import { linkTo } from '../../lib/linkTo'
import { type Cast, castClass } from './castShadow'
import styles from './Sticker.module.css'

type StickerTag = 'div' | 'h1' | 'h2' | 'h3' | 'nav' | 'p' | 'span'

/** What a sticker that is a button does to the lid. The page's script finds it by this. */
export type StickerControl = 'sound' | 'tilt'

export interface StickerProps {
  /** The sticker's id. The placement stylesheet finds the element by it. */
  readonly id: string
  /** An id in the page, for a sticker that something else is labelled by. */
  readonly anchor?: string | undefined
  /** The element to use when the sticker is neither a link nor a button. */
  readonly as?: StickerTag
  /** Where the sticker leads. A sticker with an address is always a link. */
  readonly href?: string | undefined
  /**
   * What the sticker does, when it is a button. A button does nothing without
   * the page's script, so it is hidden until that script shows it.
   */
  readonly control?: StickerControl | undefined
  /** True for a button that stays on or off. It starts off. */
  readonly toggle?: boolean
  /** An accessible name, for a sticker whose face is a drawing. */
  readonly label?: string | undefined
  /** True for a sticker drawn for the eye only. */
  readonly decorative?: boolean
  /** True for something drawn straight onto the lid: no shadow, no lift, no slap. */
  readonly flat?: boolean
  /** How its shadow is drawn: `box` for a face that is a plain box. */
  readonly cast?: Cast
  /** True when the placement gives no width and the sticker sizes itself. */
  readonly selfSized?: boolean
  readonly className?: string | undefined
  readonly children: ReactNode
}

/** The attributes only a button has. */
function buttonProps(control: StickerControl, toggle: boolean): Record<string, unknown> {
  return {
    type: 'button',
    hidden: true,
    'data-control': control,
    'aria-pressed': toggle ? 'false' : undefined,
  }
}

/** A face is a div where a div is allowed, and a span where only words are. */
function faceTag(tag: string): 'div' | 'span' {
  return tag === 'div' || tag === 'nav' ? 'div' : 'span'
}

/**
 * The placed, shadowed thing on the lid that every sticker is. It lifts under
 * the pointer and, when it is or holds a link, under keyboard focus. What
 * lifts is its face, inside it: the sticker itself keeps its place, so a
 * pointer resting on its edge stays on it and the lift cannot slide it out
 * from under the pointer and back again. A sticker that is not flat can be
 * picked up, which the page's script reads from data-grab.
 */
export function Sticker({
  id,
  anchor,
  as = 'div',
  href,
  control,
  toggle = false,
  label,
  decorative = false,
  flat = false,
  cast = 'cut',
  selfSized = false,
  className,
  children,
}: StickerProps): ReactElement {
  const tag = href !== undefined ? 'a' : control !== undefined ? 'button' : as

  return createElement(
    tag,
    {
      id: anchor,
      'data-sticker': id,
      'data-grab': flat ? undefined : '',
      className: cx(
        styles.placed,
        !flat && styles.sticker,
        !flat && castClass(cast),
        selfSized && styles.selfSized,
        tag === 'button' && styles.control,
        className,
      ),
      ...(href === undefined ? {} : linkTo(href)),
      'aria-label': label,
      'aria-hidden': decorative ? true : undefined,
      ...(tag === 'button' && control !== undefined ? buttonProps(control, toggle) : {}),
    },
    flat
      ? children
      : createElement(faceTag(tag), { className: styles.face, 'data-sticker-face': '' }, children),
  )
}
