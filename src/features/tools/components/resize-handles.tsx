import type { CSSProperties, Ref } from 'react'
import type { ResizeHandleAxis } from 'react-grid-layout'

export const RESIZE_HANDLES: readonly ResizeHandleAxis[] = [
  'n',
  's',
  'e',
  'w',
  'ne',
  'nw',
  'se',
  'sw',
]

const RESIZE_HANDLE_BASE: CSSProperties = {
  position: 'absolute',
  zIndex: 10,
  boxSizing: 'border-box',
  padding: 0,
  margin: 0,
  opacity: 0,
  transform: 'none',
  background: 'none',
  touchAction: 'none',
}

export const RESIZE_HANDLE_STYLES: Record<ResizeHandleAxis, CSSProperties> = {
  n: {
    ...RESIZE_HANDLE_BASE,
    top: 0,
    right: 0,
    bottom: 'auto',
    left: 0,
    width: 'auto',
    height: 12,
    cursor: 'ns-resize',
  },
  s: {
    ...RESIZE_HANDLE_BASE,
    top: 'auto',
    right: 0,
    bottom: 0,
    left: 0,
    width: 'auto',
    height: 12,
    cursor: 'ns-resize',
  },
  e: {
    ...RESIZE_HANDLE_BASE,
    top: 0,
    right: 0,
    bottom: 0,
    left: 'auto',
    width: 12,
    height: 'auto',
    cursor: 'ew-resize',
  },
  w: {
    ...RESIZE_HANDLE_BASE,
    top: 0,
    right: 'auto',
    bottom: 0,
    left: 0,
    width: 12,
    height: 'auto',
    cursor: 'ew-resize',
  },
  ne: {
    ...RESIZE_HANDLE_BASE,
    top: 0,
    right: 0,
    bottom: 'auto',
    left: 'auto',
    width: 24,
    height: 24,
    cursor: 'ne-resize',
  },
  nw: {
    ...RESIZE_HANDLE_BASE,
    top: 0,
    right: 'auto',
    bottom: 'auto',
    left: 0,
    width: 24,
    height: 24,
    cursor: 'nw-resize',
  },
  se: {
    ...RESIZE_HANDLE_BASE,
    top: 'auto',
    right: 0,
    bottom: 0,
    left: 'auto',
    width: 24,
    height: 24,
    cursor: 'se-resize',
  },
  sw: {
    ...RESIZE_HANDLE_BASE,
    top: 'auto',
    right: 'auto',
    bottom: 0,
    left: 0,
    width: 24,
    height: 24,
    cursor: 'sw-resize',
  },
}

export function renderResizeHandle(axis: ResizeHandleAxis, ref: Ref<HTMLElement>) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`react-resizable-handle react-resizable-handle-${axis}`}
      style={RESIZE_HANDLE_STYLES[axis]}
    />
  )
}
