import { server } from './src/mocks/node'
import { beforeAll, afterEach, afterAll } from 'vitest'

// jsdom doesn't implement elementFromPoint; prosemirror-view ≥1.41 calls it
// (posAtCoords) during cursor handling, crashing editor mounts in tests
if (typeof document !== 'undefined' && !document.elementFromPoint) {
  document.elementFromPoint = () => null
}

// jsdom lacks ResizeObserver; ui-sdk's ScrollArea observes its viewport at mount
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
}

beforeAll(() => {
  server.listen()
})

afterEach(() => {
  server.resetHandlers()
})

afterAll(() => {
  server.close()
})
