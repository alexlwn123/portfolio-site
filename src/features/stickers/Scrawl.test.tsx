import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Scrawl } from './Scrawl'
import styles from './Scrawl.module.css'
import voice from './voice.module.css'

describe('Scrawl', () => {
  it('writes its line in his marker', () => {
    const { container } = render(<Scrawl text="the long versions are further down." />)

    expect(container).toHaveTextContent('the long versions are further down.')
    expect(container.firstElementChild).toHaveClass(voice.marker ?? '')
    expect(container.firstElementChild?.tagName).toBe('SPAN')
    expect(container.firstElementChild).not.toHaveClass(styles.label ?? '')
  })

  it('writes a group’s word louder than a line', () => {
    const { container } = render(<Scrawl text="worked at" label />)

    expect(container).toHaveTextContent('worked at')
    expect(container.firstElementChild).toHaveClass(voice.marker ?? '', styles.label ?? '')
  })
})
