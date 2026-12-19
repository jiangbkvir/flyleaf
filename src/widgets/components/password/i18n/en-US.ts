export default {
  meta: { title: 'Random Password', description: 'Generate a random password by length and character set' },
  actions: { copied: 'Copied', copy: 'Copy', refresh: 'Refresh password' },
  fields: { generated: 'Generated password', length: 'Length', passwordLength: 'Password length' },
  options: { lowercase: 'Lowercase', uppercase: 'Uppercase', numbers: 'Numbers', symbols: 'Symbols' },
} as const
