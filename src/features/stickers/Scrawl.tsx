import type { ReactElement } from 'react'

import { cx } from '../../lib/classNames'
import styles from './Scrawl.module.css'
import voice from './voice.module.css'

interface ScrawlProps {
  readonly text: string
  /** True for the word over a group of stickers, which is written larger and in highlighter. */
  readonly label?: boolean
}

/** A line in his handwriting, written straight onto the lid. */
export function Scrawl({ text, label = false }: ScrawlProps): ReactElement {
  return <span className={cx(voice.marker, styles.scrawl, label && styles.label)}>{text}</span>
}
