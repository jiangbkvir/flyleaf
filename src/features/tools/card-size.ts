import { createContext, useContext } from 'react'

export interface CardViewport {
  width: number
  height: number
}

export const CardViewportContext = createContext<CardViewport>({
  width: 0,
  height: 0,
})

export function useCardViewport() {
  return useContext(CardViewportContext)
}
