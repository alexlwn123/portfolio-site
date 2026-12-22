import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { cutFont, FONT_CUTS, FONT_DIR } from '../src/design/fontSubset.ts'

/* Run with `pnpm fonts` after changing SUBSET_CHARACTERS or a font package. */
await mkdir(FONT_DIR, { recursive: true })
for (const font of FONT_CUTS) {
  const cut = await cutFont(font)
  await writeFile(resolve(FONT_DIR, font.file), cut)
  process.stdout.write(`${font.file}: ${String(cut.byteLength)} bytes\n`)
}
