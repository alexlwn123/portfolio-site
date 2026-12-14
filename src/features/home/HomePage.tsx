import type { ReactElement } from 'react'

import type { Content, Stats } from '../../content'
import type { BadgePhotoImage } from '../badge/photoSources'
import { Lid } from '../lid/Lid'
import { PinnedStrap } from '../nav/PinnedStrap'
import { Sections } from '../sections/Sections'
import styles from './HomePage.module.css'

interface HomePageProps {
  readonly content: Content
  readonly stats: Stats
  /** The badge's portrait, resolved by the page through the image pipeline. */
  readonly photo: BadgePhotoImage
}

/**
 * The home page: the lid first, then the career in full, section by section,
 * with the lanyard's strap pinned from the start of the pile on phones
 * and the end of the lid elsewhere. One script adds motion and navigation
 * cues. All destinations work without it.
 */
export function HomePage({ content, stats, photo }: HomePageProps): ReactElement {
  return (
    <main className={styles.page}>
      <Lid content={content} stats={stats} photo={photo} />
      <PinnedStrap />
      <Sections content={content} stats={stats} />
    </main>
  )
}
