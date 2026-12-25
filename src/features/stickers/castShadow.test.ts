import { describe, expect, it } from 'vitest'

import { castClass } from './castShadow'
import styles from './castShadow.module.css'

describe('castClass', () => {
  it('has a class for each way of drawing a shadow, and they are not the same one', () => {
    expect(castClass('cut')).toBe(styles.cut)
    expect(castClass('box')).toBe(styles.box)
    expect(castClass('cut')).not.toBe(castClass('box'))
  })
})
