import { createHash } from 'node:crypto'
import { relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { AstroIntegration } from 'astro'

/*
 * Names the classes of the CSS Modules in the published site. Vite's own
 * names (_label_1x2y3_12) are over a third of the home page's HTML. These are
 * five characters long. The dev server keeps the long ones, which say where a
 * rule comes from.
 */

/** Gives a class or an animation of a stylesheet its name in the page. */
export type Namer = (name: string, file: string, css: string) => string

const LETTERS = 26n
const ALPHANUMERICS = 36n
const RADIX = 36
const FIRST_LETTER = 10n
const TAIL_LENGTH = 4n

/** A letter and four letters or digits, worked out from the text alone. */
export function shortHash(text: string): string {
  const digest = BigInt(`0x${createHash('sha256').update(text).digest('hex')}`)
  const head = (FIRST_LETTER + (digest % LETTERS)).toString(RADIX)
  const tail = ((digest / LETTERS) % ALPHANUMERICS ** TAIL_LENGTH).toString(RADIX)
  return `${head}${tail.padStart(Number(TAIL_LENGTH), '0')}`
}

/**
 * The namer for a site at a root. A name depends only on the file's place in
 * the site and the name it has there, so every build gives the same ones. Two
 * that come out the same would share their rules, so that stops the build.
 */
export function createNamer(root: string, hash: (text: string) => string = shortHash): Namer {
  const taken = new Map<string, string>()

  return (name, file, css) => {
    const owner = `${relative(root, file).split(sep).join('/')} ${name}`
    const short = hash(owner)
    const holder = taken.get(short)
    if (holder !== undefined && holder !== owner) {
      throw new Error(
        `Two class names shorten to "${short}": "${holder}" and "${owner}". Rename one.`,
      )
    }
    taken.set(short, owner)
    return css.includes(`@keyframes ${name} `) ? `${name}_${short}` : short
  }
}

export function shortNames(): AstroIntegration {
  return {
    name: 'short-names',
    hooks: {
      'astro:config:setup': ({ command, config, updateConfig }) => {
        if (command === 'build') {
          const generateScopedName = createNamer(fileURLToPath(config.root))
          updateConfig({ vite: { css: { modules: { generateScopedName } } } })
        }
      },
    },
  }
}
