import { ARTBOARDS } from './artboards'
import { WIDE_COLUMNS } from './wide'

/*
 * On a laptop the pile is a bulletin board: it takes the whole width of the
 * screen. The wide board is drawn 1100 units across, in three columns, and
 * each sticker keeps the size it was drawn at. What changes on a wider screen
 * is how far apart the columns stand. The left one keeps to the board's left
 * edge, the right one to its right edge and the middle one to its middle, and
 * each moves as one piece: what the screen adds goes between the columns and
 * never into a group, which would come apart if its stickers spread too.
 */

/** The line of the board a column keeps to: its left edge, its middle or its right edge. */
export type SpreadColumn = 'left' | 'middle' | 'right'

export interface SpreadPlan {
  /** How wide the board was drawn, in units. */
  readonly width: number
  /** The column each sticker stands in. */
  readonly columns: Readonly<Record<string, SpreadColumn>>
}

/** How far across the board each column's line is: 0 on the left edge, 1 on the right. */
export const COLUMN_LINES: Readonly<Record<SpreadColumn, number>> = Object.freeze({
  left: 0,
  middle: 0.5,
  right: 1,
})

const COLUMN_NAMES = ['left', 'middle', 'right'] as const satisfies readonly SpreadColumn[]

/** Plans the spread of a board drawn so wide, from the stickers in each of its columns. */
export function spreadPlan(
  width: number,
  members: Readonly<Record<SpreadColumn, readonly string[]>>,
): SpreadPlan {
  const columns = Object.fromEntries(
    COLUMN_NAMES.flatMap((name) => members[name].map((id) => [id, name] as const)),
  )
  return Object.freeze({ width, columns: Object.freeze(columns) })
}

/** The column a sticker stands in. */
export function columnOf({ columns }: SpreadPlan, id: string): SpreadColumn {
  const column = columns[id]
  if (column === undefined) {
    throw new Error(`The sticker "${id}" is in none of the wide board's columns`)
  }
  return column
}

/**
 * Where a sticker drawn at `x` stands on a board so many units across. The
 * stylesheet says the same in CSS.
 */
export function leftAt(plan: SpreadPlan, id: string, x: number, across: number): number {
  return x + (across - plan.width) * COLUMN_LINES[columnOf(plan, id)]
}

/** The wide board's spread: every sticker of the pile on a laptop. */
export const wideSpread: SpreadPlan = spreadPlan(ARTBOARDS.wide.width, WIDE_COLUMNS)
