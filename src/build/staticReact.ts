import react from '@astrojs/react'
import type { AstroIntegration } from 'astro'

/**
 * The React integration without its half for the browser. Astro builds and
 * publishes a renderer's client entry whether or not any component hydrates,
 * and here none does: that is 220 kB of React in dist/ that no page asks for.
 * With no such entry a component that is given a client: directive would never
 * wake up. tests/build/dist.test.ts fails if a page holds one.
 */
export function staticReact(): AstroIntegration {
  const integration = react()
  const { 'astro:config:setup': setup, ...hooks } = integration.hooks

  return {
    ...integration,
    hooks: {
      ...hooks,
      'astro:config:setup': (options) =>
        setup?.({
          ...options,
          addRenderer: ({ name, serverEntrypoint }) => {
            options.addRenderer({ name, serverEntrypoint })
          },
        }),
    },
  }
}
