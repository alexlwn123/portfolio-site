import type { ReactElement } from 'react'

import { cx } from '../../lib/classNames'
import { lidAnchor } from '../lid/anchor'
import { type HomeSectionId, SECTION_IDS, sectionAnchor } from '../sections/sectionIds'
import { ArrowRight, Star } from '../stickers/illustrations/Glyphs'
import { navCopy } from './copy'
import styles from './PinnedStrap.module.css'

function SectionLink({ id }: { readonly id: HomeSectionId }): ReactElement {
  return (
    <>
      <Star className={styles.star} />
      <a className={styles.link} href={sectionAnchor(id)} data-to={id}>
        {navCopy.sections[id]}
      </a>
    </>
  )
}

/** The two ends stay within reach even when the middle of the strap scrolls. */
export function PinnedStrap(): ReactElement {
  return (
    <nav className={styles.strap} aria-label={navCopy.label} data-pinned-strap="">
      <div className={cx(styles.item, styles.buckle)}>
        <a className={styles.link} href={lidAnchor()}>
          <ArrowRight className={styles.up} />
          {navCopy.top}
        </a>
        <button
          type="button"
          className={styles.step}
          data-step="back"
          aria-label={navCopy.back}
          hidden
        >
          <ArrowRight />
        </button>
      </div>
      <ul className={styles.run} role="list">
        {SECTION_IDS.filter((id) => id !== 'contact').map((id) => (
          <li key={id} className={styles.item}>
            <SectionLink id={id} />
          </li>
        ))}
      </ul>
      <div className={cx(styles.item, styles.contact)}>
        <button
          type="button"
          className={styles.step}
          data-step="forward"
          aria-label={navCopy.forward}
          hidden
        >
          <ArrowRight />
        </button>
        <SectionLink id="contact" />
      </div>
    </nav>
  )
}
