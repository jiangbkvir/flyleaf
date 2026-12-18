import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useInViewOnce } from '@/lib/ui/use-in-view-once'
import {
  installMockIntersectionObserver,
  MockIntersectionObserver,
} from './mock-intersection-observer'

function Probe() {
  const { ref, inView } = useInViewOnce<HTMLDivElement>()
  return (
    <div ref={ref} data-testid="probe">
      {inView ? '进入视口' : '等待视口'}
    </div>
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  MockIntersectionObserver.reset()
})

describe('useInViewOnce', () => {
  it('进入视口后只触发一次', () => {
    const Observer = installMockIntersectionObserver()
    const { getByTestId } = render(<Probe />)

    expect(getByTestId('probe')).toHaveTextContent('等待视口')
    expect(Observer.instances).toHaveLength(1)

    act(() => Observer.instances[0].trigger(true))

    expect(getByTestId('probe')).toHaveTextContent('进入视口')
    expect(Observer.instances[0].disconnected).toBe(true)

    act(() => Observer.instances[0].trigger(false))
    expect(getByTestId('probe')).toHaveTextContent('进入视口')
  })

  it('不支持 IntersectionObserver 时立即视为可见', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { getByTestId } = render(<Probe />)

    expect(getByTestId('probe')).toHaveTextContent('进入视口')
  })

  it('卸载时断开观察器', () => {
    const Observer = installMockIntersectionObserver()
    const { unmount } = render(<Probe />)
    const observer = Observer.instances[0]

    unmount()

    expect(observer.disconnected).toBe(true)
  })
})
