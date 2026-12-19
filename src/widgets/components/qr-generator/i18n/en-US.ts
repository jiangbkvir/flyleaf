export default {
  meta: { title: 'QR Code Generator', description: 'Generate and download a QR code from text or a link' },
  levels: { L: '7% recovery', M: '15% recovery', Q: '25% recovery', H: '30% recovery' },
  actions: { copy: 'Copy QR code content', download: 'Download QR code', clear: 'Clear content' },
  fields: { content: 'QR code content', level: 'QR code error correction' },
  placeholders: { input: 'Enter text or a link', realtime: 'Enter text or a link to generate a QR code' },
  states: { copied: 'QR code content copied', tooLong: 'Content cannot exceed {count} characters', invalid: 'Content is too long or cannot be encoded. Shorten it and try again.', preview: 'QR code preview', empty: 'Enter content to generate a QR code', generated: 'Generated · Download PNG or copy the text', thumbnail: 'QR code thumbnail' },
} as const
