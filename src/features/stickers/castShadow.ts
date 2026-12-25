import styles from './castShadow.module.css'

/**
 * How a sticker's shadow is drawn. `cut` follows whatever outline the sticker
 * has, and has to be worked out from its drawing. `box` is for a sticker whose
 * face is a plain box with rounded corners: the face casts it itself, and it
 * costs the browser next to nothing. See castShadow.module.css.
 */
export type Cast = 'cut' | 'box'

/** The class of a sticker that casts its shadow that way. */
export function castClass(cast: Cast): string | undefined {
  return styles[cast]
}
