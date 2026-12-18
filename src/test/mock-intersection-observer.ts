import { vi } from 'vitest'

export class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = []

  readonly root = null
  readonly rootMargin: string
  readonly thresholds: ReadonlyArray<number> = [0]
  readonly targets: Element[] = []
  disconnected = false
  private readonly callback: IntersectionObserverCallback

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.callback = callback
    this.rootMargin = options?.rootMargin ?? ''
    MockIntersectionObserver.instances.push(this)
  }

  observe(target: Element) {
    this.targets.push(target)
  }

  unobserve(target: Element) {
    const index = this.targets.indexOf(target)
    if (index >= 0) this.targets.splice(index, 1)
  }

  disconnect() {
    this.disconnected = true
    this.targets.length = 0
  }

  takeRecords(): IntersectionObserverEntry[] {
    return []
  }

  trigger(isIntersecting: boolean) {
    if (this.disconnected) return
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    )
  }

  static reset() {
    MockIntersectionObserver.instances = []
  }
}

export function installMockIntersectionObserver() {
  MockIntersectionObserver.reset()
  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
  return MockIntersectionObserver
}
