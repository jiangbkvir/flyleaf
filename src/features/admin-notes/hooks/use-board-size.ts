import { useEffect, useState, type RefObject } from 'react'
import {
  BOARD_FALLBACK_HEIGHT,
  BOARD_FALLBACK_WIDTH,
} from '../model/note-board'

export interface BoardSize {
  width: number
  height: number
}

const FALLBACK_SIZE: BoardSize = {
  width: BOARD_FALLBACK_WIDTH,
  height: BOARD_FALLBACK_HEIGHT,
}

function sameSize(left: BoardSize, right: BoardSize) {
  return left.width === right.width && left.height === right.height
}

export function useBoardSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<BoardSize>(FALLBACK_SIZE)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const measure = () => {
      const rect = element.getBoundingClientRect()
      const width = element.clientWidth || rect.width || BOARD_FALLBACK_WIDTH
      const height = element.clientHeight || rect.height || BOARD_FALLBACK_HEIGHT
      const next = { width, height }
      setSize((current) => (sameSize(current, next) ? current : next))
    }

    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }

    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return size
}
