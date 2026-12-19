import { version } from '../../package.json'

export const SITE = {
  name: '扉页',
  latin: 'Flyleaf',
  slogan: '你的一天，从这里翻开',
  description: '一个以个人为中心的信息枢纽：搜索、书签、壁纸与每日起点。',
  webUrl: 'https://nav.diaomao.icu',
  version,
  links: {
    github: 'https://github.com/jiangbkvir/flyleaf',
    chromeWebStore:
      'https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab',
  },
} as const
