export default {
  meta: { title: 'QQ Avatar', description: 'View, copy, or open a high-resolution QQ avatar' },
  fields: { qq: 'QQ number', placeholder: 'Enter QQ number' },
  actions: { resolve: 'Load', copy: 'Copy avatar link', open: 'Open original avatar', retry: 'Retry' },
  labels: { avatar: 'Avatar for QQ {qq}', account: 'QQ {qq}', highResolution: '640 × 640 high-resolution avatar', fallback: 'Using fallback route' },
  states: { invalid: 'Enter a 5–12 digit QQ number that does not start with 0', copied: 'Avatar link copied', copyFailed: 'Copy failed. Copy it manually.', imageFailed: 'Avatar failed to load. Try again later.', prompt: 'Enter a QQ number to load its avatar', retryHint: 'Click Load or press Enter to retry', hint: '5–12 digits · press Enter to load quickly' },
} as const
