import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useClockFullscreen } from '@/app/shell/use-clock-fullscreen'

const root = document.documentElement
let fullscreenElement: Element | null = null
let requestFullscreen: ReturnType<typeof vi.fn>
let exitFullscreen: ReturnType<typeof vi.fn>

beforeEach(() => {
  fullscreenElement = null
  requestFullscreen = vi.fn()
  exitFullscreen = vi.fn(async () => {
    fullscreenElement = null
  })
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => fullscreenElement,
  })
  Object.defineProperty(root, 'requestFullscreen', {
    configurable: true,
    value: requestFullscreen,
  })
  Object.defineProperty(document, 'exitFullscreen', {
    configurable: true,
    value: exitFullscreen,
  })
})

afterEach(() => {
  cleanup()
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    value: undefined,
  })
  delete (root as Partial<HTMLElement>).requestFullscreen
  delete (document as Partial<Document>).exitFullscreen
})

describe('主页快捷全屏时钟生命周期', () => {
  it('关闭后延迟成功的全屏请求会立即退出原生全屏', async () => {
    let resolveRequest: () => void = () => undefined
    requestFullscreen.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveRequest = resolve
      }),
    )
    const { result } = renderHook(() => useClockFullscreen())

    act(() => result.current.open())
    expect(result.current.isOpen).toBe(true)
    expect(requestFullscreen).toHaveBeenCalledOnce()

    act(() => result.current.close())
    expect(result.current.isOpen).toBe(false)

    fullscreenElement = root
    await act(async () => {
      resolveRequest()
      await Promise.resolve()
    })
    expect(exitFullscreen).toHaveBeenCalledOnce()
  })

  it('浏览器退出原生全屏时自动关闭页面内全屏', async () => {
    requestFullscreen.mockImplementation(async () => {
      fullscreenElement = root
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    const { result } = renderHook(() => useClockFullscreen())

    await act(async () => {
      result.current.open()
      await Promise.resolve()
    })
    expect(result.current.isOpen).toBe(true)

    act(() => {
      fullscreenElement = null
      document.dispatchEvent(new Event('fullscreenchange'))
    })
    expect(result.current.isOpen).toBe(false)
  })

  it('原生全屏被拒绝时保留页面内全屏作为降级方案', async () => {
    requestFullscreen.mockRejectedValue(new Error('fullscreen blocked'))
    const { result } = renderHook(() => useClockFullscreen())

    await act(async () => {
      result.current.open()
      await Promise.resolve()
    })
    expect(result.current.isOpen).toBe(true)
    expect(fullscreenElement).toBeNull()

    act(() => result.current.close())
    expect(result.current.isOpen).toBe(false)
  })

  it('页面异常卸载时退出已进入的原生全屏', async () => {
    requestFullscreen.mockImplementation(async () => {
      fullscreenElement = root
    })
    const { result, unmount } = renderHook(() => useClockFullscreen())

    await act(async () => {
      result.current.open()
      await Promise.resolve()
    })
    expect(fullscreenElement).toBe(root)

    unmount()
    expect(exitFullscreen).toHaveBeenCalledOnce()
  })

  it('页面内全屏期间隔离背景并在退出后恢复滚动与焦点', async () => {
    requestFullscreen.mockRejectedValue(new Error('fullscreen blocked'))
    const appRoot = document.createElement('div')
    appRoot.id = 'root'
    const trigger = document.createElement('button')
    trigger.textContent = '全屏时钟'
    appRoot.appendChild(trigger)
    document.body.appendChild(appRoot)
    trigger.focus()

    const { result } = renderHook(() => useClockFullscreen())
    await act(async () => {
      result.current.open()
      await Promise.resolve()
    })

    expect(appRoot.inert).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')

    act(() => result.current.close())
    expect(appRoot.inert).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(trigger).toHaveFocus()

    appRoot.remove()
  })
})
