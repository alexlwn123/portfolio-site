/** The part of subset-font that src/design/fontSubset.ts uses. The package has no types. */
declare module 'subset-font' {
  interface SubsetOptions {
    readonly targetFormat?: 'woff2' | 'woff' | 'truetype'
    readonly preserveNameIds?: readonly number[]
    readonly notdefOutline?: boolean
  }

  export default function subsetFont(
    font: Buffer,
    characters: string,
    options?: SubsetOptions,
  ): Promise<Buffer>
}
