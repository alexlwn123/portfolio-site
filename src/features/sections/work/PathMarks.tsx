import type { ReactElement } from 'react'

import { cx } from '../../../lib/classNames'
import { formatPartialDate, isoDate } from '../../../lib/formatDate'
import { Lines } from '../../stickers/Lines'
import voice from '../../stickers/voice.module.css'
import { entryAnchor, sectionAnchor } from '../sectionIds'
import { Stuck } from '../Stuck'
import { type Counted, workCopy } from './copy'
import { organizedLine, plural, winLine } from './describe'
import { markSection, type PathMark } from './path'
import styles from './PathMarks.module.css'

type MarkOf<Kind extends PathMark['kind']> = Extract<PathMark, { readonly kind: Kind }>

interface TallyProps {
  readonly count: number
  readonly words: Counted
  /** What the count is of, line by line. */
  readonly children: ReactElement | readonly ReactElement[]
}

/** How many, in the display face, then of what, and the lines that say which. */
function Tally({ count, words, children }: TallyProps): ReactElement {
  return (
    <>
      <span className={cx(voice.display, styles.figure)} data-figure="">
        {count}
      </span>{' '}
      <span className={styles.text}>
        <span className={cx(voice.label, styles.unit)}>{plural(count, words)}</span>{' '}
        <span className={styles.lines}>{children}</span>
      </span>
    </>
  )
}

function WinsFace({ wins }: MarkOf<'wins'>): ReactElement {
  return (
    <span className={cx(styles.face, styles.wins)}>
      <Tally count={wins.length} words={workCopy.marks.wins}>
        {wins.map((win) => {
          const { name, detail } = winLine(win)
          return (
            <span key={win.id} className={styles.line}>
              <span className={styles.name}>{name}</span> <span>{detail}</span>{' '}
            </span>
          )
        })}
      </Tally>
    </span>
  )
}

function OrganizedFace({ events }: MarkOf<'organized'>): ReactElement {
  return (
    <span className={cx(styles.face, styles.organized)}>
      <Tally count={events.length} words={workCopy.marks.organized}>
        <span className={styles.line}>{organizedLine(events)}</span>
      </Tally>
    </span>
  )
}

/** A year's patent filings: how many, and the day each was filed. */
function FiledFace({ patents }: MarkOf<'filed'>): ReactElement {
  return (
    <span className={cx(styles.face, styles.filed)}>
      <Tally count={patents.length} words={workCopy.marks.filed}>
        {patents.map((patent) => (
          <span key={patent.id} className={styles.line}>
            <time className={styles.name} dateTime={isoDate(patent.filed)}>
              {formatPartialDate(patent.filed)}
            </time>{' '}
          </span>
        ))}
      </Tally>
    </span>
  )
}

function FirstTalkFace({ talk, date }: MarkOf<'firstTalk'>): ReactElement {
  return (
    <span className={cx(styles.face, styles.firstTalk)}>
      <span className={cx(voice.label, styles.kicker)}>
        <Lines lines={workCopy.marks.firstTalk} />
      </span>
      <span className={styles.lines}>
        <span className={cx(styles.line, styles.name)}>{talk.title} </span>
        <span className={styles.line}>
          {talk.venue !== null && <>{talk.venue.name} · </>}
          <time dateTime={isoDate(date)}>{formatPartialDate(date)}</time>
        </span>
      </span>
    </span>
  )
}

function MarkFace({ mark }: { readonly mark: PathMark }): ReactElement {
  switch (mark.kind) {
    case 'wins':
      return <WinsFace {...mark} />
    case 'organized':
      return <OrganizedFace {...mark} />
    case 'filed':
      return <FiledFace {...mark} />
    case 'firstTalk':
      return <FirstTalkFace {...mark} />
  }
}

// A single record has its own destination. Totals for several records open the section.
function markAnchor(mark: PathMark): string {
  if (mark.kind === 'firstTalk') {
    return entryAnchor('talks', mark.talk.id)
  }
  const records =
    mark.kind === 'wins' ? mark.wins : mark.kind === 'filed' ? mark.patents : mark.events
  const section = markSection(mark.kind)
  const [only] = records
  return only && records.length === 1 ? entryAnchor(section, only.id) : sectionAnchor(section)
}

/**
 * How a year's stickers are set out. Abreast, where no job began that year
 * and they have the whole side to themselves. Beside a job's tag that has
 * room to hang past the years after it. Down the side of a tag that has none,
 * one under another, since the year is as long as its tag whatever they do.
 */
export type MarksLayout = 'abreast' | 'beside' | 'down'

interface PathMarksProps {
  readonly marks: readonly PathMark[]
  readonly year: number
  readonly layout?: MarksLayout
}

/**
 * The small stickers on the other side of the rule: what else happened in a
 * year. Each is a link to the section that tells the rest.
 */
export function PathMarks({
  marks,
  year,
  layout = 'abreast',
}: PathMarksProps): ReactElement | null {
  if (marks.length === 0) {
    return null
  }

  return (
    <ul
      className={cx(styles.marks, styles[layout])}
      role="list"
      aria-label={workCopy.marks.also(year)}
      data-marks=""
      data-layout={layout}
    >
      {marks.map((mark) => (
        <li key={mark.kind} className={styles.item} data-mark={mark.kind}>
          <Stuck href={markAnchor(mark)} cast={mark.kind === 'firstTalk' ? 'cut' : 'box'}>
            <MarkFace mark={mark} />
          </Stuck>
        </li>
      ))}
    </ul>
  )
}
