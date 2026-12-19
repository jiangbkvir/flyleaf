export default {
  meta: { title: 'KFC Thursday Copy', description: 'Get a random KFC Thursday message to copy or refresh' },
  actions: { copy: 'Copy KFC Thursday message', refresh: 'Get another KFC Thursday message' },
  states: { unsupportedClipboard: 'Automatic copying is not supported by this browser', copied: 'KFC Thursday message copied', copyFailed: 'Copy failed. Please select and copy the text manually.', loadFailed: 'Could not load the message. Refresh to try again.', empty: 'No message available. Refresh to get one.' },
  title: 'KFC Thursday', item: '60s message #{index}',
} as const
