import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Pill } from './Pill'
import styles from './Pill.module.css'
import tones from './tones.module.css'

describe('Pill', () => {
  it('prints its word in its tone', () => {
    render(<Pill text="Nairobi" tone="mint" />)

    expect(screen.getByText('Nairobi')).toHaveClass(styles.pill ?? '', tones.mint ?? '')
  })
})
