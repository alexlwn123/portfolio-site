import type { ReactElement } from 'react'

import { cx } from '../../../../lib/classNames'
import paint from '../../../stickers/paint.module.css'
import styles from './art.module.css'
import { DieCut } from './DieCut'
import type { DrawingProps } from './drawing'
import { Lettering } from './Lettering'

/** On the brass plate screwed under the jacks. */
const NAME = Object.freeze({ x: 110, y: 170, width: 150, max: 26 })

/** The jacks, two rows of three. */
const JACKS = ['58 56', '110 56', '162 56', '58 104', '110 104', '162 104'] as const

interface CordSpec {
  /** The jacks it is plugged into, as "x y". */
  readonly from: string
  readonly to: string
  /** The two control points of the curve it hangs in. */
  readonly sag: string
  readonly tone: string | undefined
  readonly plug: string | undefined
}

/** Two cords patched across each other, each from a top jack to a bottom one. */
const CORDS: readonly CordSpec[] = [
  { from: '58 56', to: '162 104', sag: '56 124 160 138', tone: styles.hiLine, plug: paint.hi },
  { from: '162 56', to: '58 104', sag: '164 124 60 138', tone: styles.gumLine, plug: paint.gum },
]

const cordPath = ({ from, sag, to }: CordSpec): string => `M${from}C${sag} ${to}`

function Jack({ at }: { readonly at: string }): ReactElement {
  const [x, y] = at.split(' ')
  return (
    <>
      <circle className={cx(paint.white, paint.inkLine)} cx={x} cy={y} r="12" strokeWidth="3.5" />
      <circle className={paint.ink} cx={x} cy={y} r="4.5" />
    </>
  )
}

/** A cord drawn in ink and then in its colour, so it keeps an outline where it crosses. */
function Cord({ cord }: { readonly cord: CordSpec }): ReactElement {
  const d = cordPath(cord)
  return (
    <>
      <path className={cx(paint.hollow, paint.inkLine, styles.pen)} d={d} strokeWidth="11" />
      <path className={cx(paint.hollow, cord.tone, styles.pen)} d={d} strokeWidth="5" />
    </>
  )
}

/** The plug at each end of a cord, seated in its jack. */
function Plugs({ cord }: { readonly cord: CordSpec }): ReactElement {
  return (
    <>
      {[cord.from, cord.to].map((end) => {
        const [x, y] = end.split(' ')
        return (
          <circle
            key={end}
            className={cx(cord.plug, paint.inkLine)}
            cx={x}
            cy={y}
            r="9"
            strokeWidth="3.5"
          />
        )
      })}
    </>
  )
}

/** An operator's patch panel: six jacks, two cords crossed between them, the name on its plate. */
export function PatchPanel({ id, lines }: DrawingProps): ReactElement {
  return (
    <DieCut id={id} viewBox="0 0 220 210">
      <rect
        className={cx(paint.tang, paint.inkLine)}
        x="14"
        y="14"
        width="192"
        height="186"
        rx="20"
        strokeWidth="6"
      />
      <rect
        className={cx(paint.hollow, paint.inkLine)}
        x="28"
        y="28"
        width="164"
        height="108"
        rx="12"
        strokeWidth="2.4"
      />
      {JACKS.map((at) => (
        <Jack key={at} at={at} />
      ))}
      {CORDS.map((cord) => (
        <Cord key={cord.from} cord={cord} />
      ))}
      {CORDS.map((cord) => (
        <Plugs key={cord.from} cord={cord} />
      ))}
      <rect className={paint.ink} x="26" y="148" width="168" height="44" rx="12" />
      <Lettering lines={[lines.join(' ')]} at={NAME} tone={paint.hi} />
    </DieCut>
  )
}
