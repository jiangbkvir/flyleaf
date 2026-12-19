export type AdminNoteSticker = 'star' | 'sparkles' | 'flower' | 'heart'

interface PaperTone {
  paper: string
  ink: string
  tape: string
}

const PAPER_TONES: PaperTone[] = [
  { paper: '#f6e7a8', ink: '#372d1b', tape: 'rgba(255, 255, 255, 0.5)' },
  { paper: '#f3c9c5', ink: '#3e2626', tape: 'rgba(255, 252, 247, 0.52)' },
  { paper: '#c9def1', ink: '#263443', tape: 'rgba(255, 255, 255, 0.48)' },
  { paper: '#cbe4ce', ink: '#23372b', tape: 'rgba(252, 255, 250, 0.5)' },
  { paper: '#ddd1ee', ink: '#34283f', tape: 'rgba(255, 251, 255, 0.46)' },
  { paper: '#f2d3b8', ink: '#3c2c22', tape: 'rgba(255, 253, 246, 0.5)' },
]

const STICKERS: AdminNoteSticker[] = ['star', 'sparkles', 'flower', 'heart']

export interface AdminNoteVisual {
  paper: string
  ink: string
  tape: string
  rotation: number
  mobileRotation: number
  offsetX: number
  tapeLeft: number
  tapeRotation: number
  sticker: AdminNoteSticker
  stickerRotation: number
}

export function hashAdminNoteId(id: string) {
  let hash = 2_166_136_261
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index)
    hash = Math.imul(hash, 16_777_619)
  }
  return hash >>> 0
}

function nextSeed(seed: number) {
  let value = seed || 0x9e3779b9
  value ^= value << 13
  value ^= value >>> 17
  value ^= value << 5
  return value >>> 0
}

function between(seed: number, min: number, max: number) {
  return min + (seed / 0xffffffff) * (max - min)
}

export function adminNoteVisual(id: string): AdminNoteVisual {
  let seed = hashAdminNoteId(id)
  seed = nextSeed(seed)
  const tone = PAPER_TONES[seed % PAPER_TONES.length]
  seed = nextSeed(seed)
  const rotation = between(seed, -3.5, 3.5)
  seed = nextSeed(seed)
  const offsetX = between(seed, -4, 4)
  seed = nextSeed(seed)
  const tapeLeft = between(seed, 20, 74)
  seed = nextSeed(seed)
  const tapeRotation = between(seed, -10, 10)
  seed = nextSeed(seed)
  const sticker = STICKERS[seed % STICKERS.length]
  seed = nextSeed(seed)
  const stickerRotation = between(seed, -16, 16)

  return {
    paper: tone.paper,
    ink: tone.ink,
    tape: tone.tape,
    rotation,
    mobileRotation: rotation * 0.45,
    offsetX,
    tapeLeft,
    tapeRotation,
    sticker,
    stickerRotation,
  }
}
