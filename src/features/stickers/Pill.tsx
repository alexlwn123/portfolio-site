import type { ReactElement } from 'react'

import { cx } from '../../lib/classNames'
import styles from './Pill.module.css'
import { type Tone, toneClass } from './tones'

interface PillProps {
  readonly text: string
  readonly tone: Tone
}

export function Pill({ text, tone }: PillProps): ReactElement {
  return <span className={cx(styles.pill, toneClass(tone))}>{text}</span>
}
