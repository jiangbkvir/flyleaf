import { emptyBoard } from '@/lib/model/board/board'
import type { ProfilePayload, ToolsData } from '@/types'

export function signatureOf(data: ProfilePayload) {
  return JSON.stringify({
    settings: data.settings,
    sites: data.sites,
    engines: data.engines,
    board: data.board,
    tools: data.tools,
  })
}

export function payloadOf(
  settings: ProfilePayload['settings'],
  sites: ProfilePayload['sites'],
  engines: ProfilePayload['engines'],
  board: ProfilePayload['board'] = emptyBoard(),
  tools?: ToolsData,
): ProfilePayload {
  return { settings, sites, engines, board, tools }
}
