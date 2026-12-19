import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { z } from 'zod'
import type { BackupFile, ToolCardConfig, ToolPageData } from '@/types'
import {
  boardDataSchema,
  enginesSchema,
  settingsSchema,
  siteDataSchema,
  toolCardSchema,
  toolPageSchema,
} from './schema'
import type { MessageTranslator } from '@/lib/i18n/types'
import { translateCurrentMessage } from '@/lib/i18n/current'
import { LocalizedError } from '@/lib/i18n/errors'

const MANIFEST_PATH = 'manifest.json'
const SETTINGS_PATH = 'settings.json'
const SITES_PATH = 'sites.json'
const ENGINES_PATH = 'engines.json'
const BOARD_PATH = 'board.json'
const TOOLS_PAGES_PATH = 'tools/pages.json'
const TOOLS_CARDS_DIR = 'tools/cards/'

const manifestSchema = z.object({
  app: z.literal('flyleaf'),
  format: z.literal('zip'),
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  files: z.array(z.string()),
})

const toolPagesSchema = z.object({
  schemaVersion: z.literal(1),
  pages: z.array(toolPageSchema),
  activePageId: z.string(),
})

export interface BackupArchiveResult {
  backup: BackupFile
  warnings: string[]
}

function cardPath(instanceId: string) {
  return `${TOOLS_CARDS_DIR}${encodeURIComponent(instanceId)}.json`
}

function parseJson(value: Uint8Array): unknown {
  return JSON.parse(strFromU8(value))
}

export function buildBackupArchive(backup: BackupFile): Uint8Array {
  const files: Record<string, Uint8Array> = {}
  const paths: string[] = []

  const put = (path: string, value: unknown) => {
    files[path] = strToU8(JSON.stringify(value, null, 2))
    paths.push(path)
  }

  put(SETTINGS_PATH, backup.settings)
  put(SITES_PATH, backup.sites)
  put(ENGINES_PATH, backup.engines)
  if (backup.board) put(BOARD_PATH, backup.board)

  if (backup.tools) {
    const { schemaVersion, pages, activePageId } = backup.tools
    put(TOOLS_PAGES_PATH, { schemaVersion, pages, activePageId })
    for (const [instanceId, card] of Object.entries(backup.tools.cards)) {
      put(cardPath(instanceId), card)
    }
  }

  put(MANIFEST_PATH, {
    app: 'flyleaf',
    format: 'zip',
    schemaVersion: 1,
    exportedAt: backup.exportedAt,
    files: [...paths, MANIFEST_PATH],
  })

  return zipSync(files, { level: 6 })
}

function requiredJson(
  files: Record<string, Uint8Array>,
  path: string,
  translate: MessageTranslator,
): unknown {
  const value = files[path]
  if (!value) {
    throw new LocalizedError(
      translate('backupArchive.missingFile', { path }),
    )
  }
  return parseJson(value)
}

export function parseBackupArchive(
  input: Uint8Array,
  translate: MessageTranslator = translateCurrentMessage,
): BackupArchiveResult {
  const files = unzipSync(input)
  const manifest = manifestSchema.safeParse(
    requiredJson(files, MANIFEST_PATH, translate),
  )
  if (!manifest.success) {
    throw new LocalizedError(translate('backupArchive.invalidZip'))
  }

  const settings = settingsSchema.safeParse(
    requiredJson(files, SETTINGS_PATH, translate),
  )
  if (!settings.success) {
    throw new LocalizedError(translate('backupArchive.settingsInvalid'))
  }
  const sites = siteDataSchema.safeParse(requiredJson(files, SITES_PATH, translate))
  if (!sites.success) {
    throw new LocalizedError(translate('backupArchive.sitesInvalid'))
  }
  const engines = enginesSchema.safeParse(
    requiredJson(files, ENGINES_PATH, translate),
  )
  if (!engines.success) {
    throw new LocalizedError(translate('backupArchive.enginesInvalid'))
  }

  const warnings: string[] = []
  const board = files[BOARD_PATH] ? boardDataSchema.safeParse(parseJson(files[BOARD_PATH])) : null
  if (board && !board.success) warnings.push(translate('backupArchive.boardCorrupt'))

  let tools: BackupFile['tools']
  if (files[TOOLS_PAGES_PATH]) {
    const pages = toolPagesSchema.safeParse(parseJson(files[TOOLS_PAGES_PATH]))
    if (!pages.success) {
      warnings.push(translate('backupArchive.toolsPagesCorrupt'))
    } else {
      const cards: Record<string, ToolCardConfig> = {}
      for (const [path, value] of Object.entries(files)) {
        if (!path.startsWith(TOOLS_CARDS_DIR) || !path.endsWith('.json')) continue
        const fileName = path.slice(TOOLS_CARDS_DIR.length, -'.json'.length)
        let instanceId = fileName
        try {
          instanceId = decodeURIComponent(fileName)
        } catch {
          warnings.push(translate('backupArchive.fileNameInvalid', { path }))
          continue
        }
        try {
          const parsed = toolCardSchema.safeParse(parseJson(value))
          if (!parsed.success) {
            warnings.push(
              translate('backupArchive.cardInvalid', { id: instanceId }),
            )
            continue
          }
          cards[instanceId] = parsed.data
        } catch {
          warnings.push(
            translate('backupArchive.cardUnreadable', { id: instanceId }),
          )
        }
      }
      tools = {
        schemaVersion: 1,
        pages: pages.data.pages as ToolPageData[],
        activePageId: pages.data.activePageId,
        cards,
      }
    }
  }

  return {
    warnings,
    backup: {
      app: 'flyleaf',
      schemaVersion: 1,
      exportedAt: manifest.data.exportedAt,
      settings: settings.data as BackupFile['settings'],
      sites: sites.data as BackupFile['sites'],
      engines: engines.data as BackupFile['engines'],
      board: board?.success ? board.data : undefined,
      tools,
    },
  }
}
