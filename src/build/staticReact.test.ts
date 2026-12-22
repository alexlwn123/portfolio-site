// @vitest-environment node
import type { HookParameters } from 'astro'
import { describe, expect, it, vi } from 'vitest'

import { staticReact } from './staticReact'

type Setup = HookParameters<'astro:config:setup'>

function setUp() {
  const addRenderer = vi.fn<Setup['addRenderer']>()
  const updateConfig = vi.fn()
  const integration = staticReact()
  const options = { command: 'build', addRenderer, updateConfig, injectScript: vi.fn() }
  void integration.hooks['astro:config:setup']?.(options as unknown as Setup)
  return { integration, addRenderer, updateConfig }
}

describe('React for a site that hydrates nothing', () => {
  it('renders components on the server, as the React integration does', () => {
    const { integration, addRenderer, updateConfig } = setUp()

    expect(integration.name).toBe('@astrojs/react')
    expect(addRenderer).toHaveBeenCalledOnce()
    expect(addRenderer.mock.calls[0]?.[0].serverEntrypoint).toBeTruthy()
    expect(updateConfig).toHaveBeenCalled()
  })

  it('names no client entry, so the build emits no copy of React', () => {
    const { addRenderer } = setUp()

    expect(addRenderer.mock.calls[0]?.[0].clientEntrypoint).toBeUndefined()
  })
})
