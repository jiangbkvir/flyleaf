import type {
  BookmarkCategory,
  BookmarkGroup,
  LinkItem,
  SiteData,
  SupportedLocale,
} from '@/types'

let linkCounter = 0
let groupCounter = 0

function link(title: string, url: string): LinkItem {
  linkCounter += 1
  return {
    id: `seed-link-${linkCounter}`,
    title,
    url,
    order: linkCounter,
    visible: true,
  }
}

function group(name: string, links: Array<[string, string]>): BookmarkGroup {
  groupCounter += 1
  return {
    id: `seed-group-${groupCounter}`,
    name,
    order: groupCounter,
    visible: true,
    links: links.map(([title, url]) => link(title, url)),
  }
}

function category(name: string, groups: BookmarkGroup[]): BookmarkCategory {
  return {
    id: `seed-cat-${name}`,
    name,
    order: groups[0]?.order ?? 0,
    visible: true,
    groups,
  }
}

const daily = category('日常', [
  group('常用', [
    ['百度', 'https://www.baidu.com/'],
    ['知乎', 'https://www.zhihu.com/'],
    ['微博', 'https://weibo.com/'],
    ['哔哩哔哩', 'https://www.bilibili.com/'],
    ['淘宝', 'https://www.taobao.com/'],
    ['京东', 'https://www.jd.com/'],
  ]),
  group('工具', [
    ['QQ 邮箱', 'https://mail.qq.com/'],
    ['百度网盘', 'https://pan.baidu.com/'],
    ['天气网', 'https://www.tianqi.com/'],
    ['快递 100', 'https://www.kuaidi100.com/'],
    ['百度翻译', 'https://fanyi.baidu.com/'],
    ['万年历', 'https://wannianli.tianqi.com/'],
  ]),
  group('资讯', [
    ['今日头条', 'https://www.toutiao.com/'],
    ['新浪新闻', 'https://news.sina.com.cn/'],
    ['腾讯新闻', 'https://news.qq.com/'],
    ['澎湃新闻', 'https://www.thepaper.cn/'],
    ['36 氪', 'https://36kr.com/'],
    ['少数派', 'https://sspai.com/'],
  ]),
])

const life = category('生活', [
  group('购物', [
    ['淘宝', 'https://www.taobao.com/'],
    ['天猫', 'https://www.tmall.com/'],
    ['京东', 'https://www.jd.com/'],
    ['拼多多', 'https://www.pinduoduo.com/'],
    ['唯品会', 'https://www.vip.com/'],
    ['闲鱼', 'https://www.goofish.com/'],
  ]),
  group('出行', [
    ['铁路 12306', 'https://www.12306.cn/'],
    ['高德地图', 'https://www.amap.com/'],
    ['百度地图', 'https://map.baidu.com/'],
    ['携程', 'https://www.ctrip.com/'],
    ['飞猪', 'https://www.fliggy.com/'],
    ['滴滴出行', 'https://www.didiglobal.com/'],
  ]),
  group('服务', [
    ['美团', 'https://www.meituan.com/'],
    ['大众点评', 'https://www.dianping.com/'],
    ['饿了么', 'https://www.ele.me/'],
    ['支付宝', 'https://www.alipay.com/'],
    ['58 同城', 'https://www.58.com/'],
    ['中国天气', 'https://www.weather.com.cn/'],
  ]),
])

const fun = category('娱乐', [
  group('音乐', [
    ['网易云音乐', 'https://music.163.com/'],
    ['QQ 音乐', 'https://y.qq.com/'],
    ['酷狗音乐', 'https://www.kugou.com/'],
    ['喜马拉雅', 'https://www.ximalaya.com/'],
    ['咪咕音乐', 'https://music.migu.cn/'],
    ['Spotify', 'https://open.spotify.com/'],
  ]),
  group('游戏', [
    ['Steam', 'https://store.steampowered.com/'],
    ['TapTap', 'https://www.taptap.cn/'],
    ['米游社', 'https://www.miyoushe.com/'],
    ['游民星空', 'https://www.gamersky.com/'],
    ['3DM', 'https://www.3dmgame.com/'],
    ['英雄联盟', 'https://lol.qq.com/'],
  ]),
])

const learn = category('学习', [
  group('知识', [
    ['维基百科', 'https://zh.wikipedia.org/'],
    ['知乎', 'https://www.zhihu.com/'],
    ['豆瓣', 'https://www.douban.com/'],
    ['中国大学 MOOC', 'https://www.icourse163.org/'],
    ['学堂在线', 'https://www.xuetangx.com/'],
    ['国家智慧教育', 'https://www.smartedu.cn/'],
  ]),
  group('阅读', [
    ['微信读书', 'https://weread.qq.com/'],
    ['豆瓣读书', 'https://book.douban.com/'],
    ['起点中文网', 'https://www.qidian.com/'],
    ['番茄小说', 'https://fanqienovel.com/'],
    ['得到', 'https://www.dedao.cn/'],
    ['三联生活周刊', 'https://www.lifeweek.com.cn/'],
  ]),
  group('语言', [
    ['百度翻译', 'https://fanyi.baidu.com/'],
    ['有道翻译', 'https://fanyi.youdao.com/'],
    ['欧路词典', 'https://dict.eudic.net/'],
    ['沪江英语', 'https://www.hujiang.com/'],
    ['多邻国', 'https://www.duolingo.com/'],
    ['扇贝', 'https://www.shanbay.com/'],
  ]),
])

const dev = category('开发', [
  group('代码', [
    ['GitHub', 'https://github.com/'],
    ['Gitee', 'https://gitee.com/'],
    ['GitLab', 'https://gitlab.com/'],
    ['Stack Overflow', 'https://stackoverflow.com/'],
    ['NPM', 'https://www.npmjs.com/'],
    ['MDN', 'https://developer.mozilla.org/zh-CN/'],
  ]),
  group('工具', [
    ['Can I Use', 'https://caniuse.com/'],
    ['Iconfont', 'https://www.iconfont.cn/'],
    ['CodePen', 'https://codepen.io/'],
    ['Regex101', 'https://regex101.com/'],
    ['JSON.cn', 'https://www.json.cn/'],
    ['掘金', 'https://juejin.cn/'],
  ]),
  group('设计', [
    ['Figma', 'https://www.figma.com/'],
    ['Dribbble', 'https://dribbble.com/'],
    ['Behance', 'https://www.behance.net/'],
    ['站酷', 'https://www.zcool.com.cn/'],
    ['花瓣', 'https://huaban.com/'],
    ['Unsplash', 'https://unsplash.com/'],
  ]),
])

const ai = category('AI', [
  group('助手', [
    ['ChatGPT', 'https://chatgpt.com/'],
    ['Claude', 'https://claude.ai/'],
    ['Gemini', 'https://gemini.google.com/'],
    ['DeepSeek', 'https://chat.deepseek.com/'],
    ['Kimi', 'https://kimi.moonshot.cn/'],
    ['豆包', 'https://www.doubao.com/'],
  ]),
  group('国内', [
    ['腾讯元宝', 'https://yuanbao.tencent.com/'],
    ['秘塔 AI', 'https://metaso.cn/'],
    ['通义千问', 'https://tongyi.aliyun.com/'],
    ['文心一言', 'https://yiyan.baidu.com/'],
    ['智谱清言', 'https://chatglm.cn/'],
    ['讯飞星火', 'https://xinghuo.xfyun.cn/'],
  ]),
  group('创作', [
    ['即梦 AI', 'https://jimeng.jianying.com/'],
    ['可灵 AI', 'https://klingai.kuaishou.com/'],
    ['Midjourney', 'https://www.midjourney.com/'],
    ['Runway', 'https://runwayml.com/'],
    ['Suno', 'https://suno.com/'],
    ['ModelScope', 'https://modelscope.cn/'],
  ]),
])

export const SEED_SITES: SiteData = {
  schemaVersion: 1,
  categories: [daily, life, fun, learn, dev, ai].map((item, index) => ({
    ...item,
    order: index,
  })),
}

let globalLinkCounter = 0
let globalGroupCounter = 0

function globalLink(title: string, url: string): LinkItem {
  globalLinkCounter += 1
  return {
    id: `seed-global-link-${globalLinkCounter}`,
    title,
    url,
    order: globalLinkCounter,
    visible: true,
  }
}

function globalGroup(name: string, links: Array<[string, string]>): BookmarkGroup {
  globalGroupCounter += 1
  return {
    id: `seed-global-group-${globalGroupCounter}`,
    name,
    order: globalGroupCounter,
    visible: true,
    links: links.map(([title, url]) => globalLink(title, url)),
  }
}

function globalCategory(name: string, groups: BookmarkGroup[]): BookmarkCategory {
  return {
    id: `seed-global-cat-${name.toLowerCase().replace(/\s+/gu, '-')}`,
    name,
    order: groups[0]?.order ?? 0,
    visible: true,
    groups,
  }
}

const globalDaily = globalCategory('Daily', [
  globalGroup('Essentials', [
    ['Google', 'https://www.google.com/'],
    ['Gmail', 'https://mail.google.com/'],
    ['YouTube', 'https://www.youtube.com/'],
    ['Reddit', 'https://www.reddit.com/'],
    ['Wikipedia', 'https://www.wikipedia.org/'],
    ['X', 'https://x.com/'],
  ]),
  globalGroup('Utilities', [
    ['Google Maps', 'https://maps.google.com/'],
    ['Google Translate', 'https://translate.google.com/'],
    ['Outlook', 'https://outlook.live.com/'],
    ['Dropbox', 'https://www.dropbox.com/'],
    ['Notion', 'https://www.notion.so/'],
    ['Speedtest', 'https://www.speedtest.net/'],
  ]),
])

const globalNews = globalCategory('News', [
  globalGroup('World', [
    ['BBC News', 'https://www.bbc.com/news'],
    ['Reuters', 'https://www.reuters.com/'],
    ['AP News', 'https://apnews.com/'],
    ['Al Jazeera', 'https://www.aljazeera.com/'],
    ['The Guardian', 'https://www.theguardian.com/'],
    ['NPR', 'https://www.npr.org/'],
  ]),
  globalGroup('Tech & Business', [
    ['The Verge', 'https://www.theverge.com/'],
    ['TechCrunch', 'https://techcrunch.com/'],
    ['Bloomberg', 'https://www.bloomberg.com/'],
    ['CNBC', 'https://www.cnbc.com/'],
    ['Financial Times', 'https://www.ft.com/'],
    ['Wired', 'https://www.wired.com/'],
  ]),
])

const globalSocial = globalCategory('Social', [
  globalGroup('Connect', [
    ['Facebook', 'https://www.facebook.com/'],
    ['Instagram', 'https://www.instagram.com/'],
    ['LinkedIn', 'https://www.linkedin.com/'],
    ['Discord', 'https://discord.com/'],
    ['WhatsApp Web', 'https://web.whatsapp.com/'],
    ['Telegram Web', 'https://web.telegram.org/'],
  ]),
  globalGroup('Communities', [
    ['Pinterest', 'https://www.pinterest.com/'],
    ['Quora', 'https://www.quora.com/'],
    ['Mastodon', 'https://mastodon.social/'],
    ['Bluesky', 'https://bsky.app/'],
    ['Threads', 'https://www.threads.net/'],
    ['Tumblr', 'https://www.tumblr.com/'],
  ]),
])

const globalShopping = globalCategory('Shopping', [
  globalGroup('Marketplaces', [
    ['Amazon', 'https://www.amazon.com/'],
    ['eBay', 'https://www.ebay.com/'],
    ['Etsy', 'https://www.etsy.com/'],
    ['Walmart', 'https://www.walmart.com/'],
    ['Target', 'https://www.target.com/'],
    ['Best Buy', 'https://www.bestbuy.com/'],
  ]),
  globalGroup('Home & Style', [
    ['IKEA', 'https://www.ikea.com/'],
    ['Costco', 'https://www.costco.com/'],
    ['Home Depot', 'https://www.homedepot.com/'],
    ['AliExpress', 'https://www.aliexpress.com/'],
    ['Temu', 'https://www.temu.com/'],
    ['SHEIN', 'https://www.shein.com/'],
  ]),
])

const globalEntertainment = globalCategory('Entertainment', [
  globalGroup('Streaming', [
    ['Netflix', 'https://www.netflix.com/'],
    ['Spotify', 'https://open.spotify.com/'],
    ['Disney+', 'https://www.disneyplus.com/'],
    ['Prime Video', 'https://www.primevideo.com/'],
    ['Hulu', 'https://www.hulu.com/'],
    ['Max', 'https://www.max.com/'],
  ]),
  globalGroup('Games & Media', [
    ['Twitch', 'https://www.twitch.tv/'],
    ['Steam', 'https://store.steampowered.com/'],
    ['Epic Games', 'https://store.epicgames.com/'],
    ['IMDb', 'https://www.imdb.com/'],
    ['Rotten Tomatoes', 'https://www.rottentomatoes.com/'],
    ['Letterboxd', 'https://letterboxd.com/'],
  ]),
])

const globalLearning = globalCategory('Learning', [
  globalGroup('Courses', [
    ['Khan Academy', 'https://www.khanacademy.org/'],
    ['Coursera', 'https://www.coursera.org/'],
    ['edX', 'https://www.edx.org/'],
    ['MIT OpenCourseWare', 'https://ocw.mit.edu/'],
    ['Harvard Online', 'https://online.harvard.edu/'],
    ['Codecademy', 'https://www.codecademy.com/'],
  ]),
  globalGroup('Reference', [
    ['Duolingo', 'https://www.duolingo.com/'],
    ['TED', 'https://www.ted.com/'],
    ['Quizlet', 'https://quizlet.com/'],
    ['Wolfram Alpha', 'https://www.wolframalpha.com/'],
    ['Brilliant', 'https://brilliant.org/'],
    ['OpenStax', 'https://openstax.org/'],
  ]),
])

const globalDevelopment = globalCategory('Development', [
  globalGroup('Code & Docs', [
    ['GitHub', 'https://github.com/'],
    ['Stack Overflow', 'https://stackoverflow.com/'],
    ['MDN', 'https://developer.mozilla.org/en-US/'],
    ['npm', 'https://www.npmjs.com/'],
    ['GitLab', 'https://gitlab.com/'],
    ['Docker Hub', 'https://hub.docker.com/'],
  ]),
  globalGroup('Build & Discover', [
    ['Hacker News', 'https://news.ycombinator.com/'],
    ['Product Hunt', 'https://www.producthunt.com/'],
    ['Can I Use', 'https://caniuse.com/'],
    ['Vercel', 'https://vercel.com/'],
    ['CodePen', 'https://codepen.io/'],
    ['Replit', 'https://replit.com/'],
  ]),
])

const globalAi = globalCategory('AI', [
  globalGroup('Assistants', [
    ['ChatGPT', 'https://chatgpt.com/'],
    ['Claude', 'https://claude.ai/'],
    ['Gemini', 'https://gemini.google.com/'],
    ['Perplexity', 'https://www.perplexity.ai/'],
    ['Microsoft Copilot', 'https://copilot.microsoft.com/'],
    ['Mistral', 'https://chat.mistral.ai/'],
  ]),
  globalGroup('Creation & Models', [
    ['Hugging Face', 'https://huggingface.co/'],
    ['Midjourney', 'https://www.midjourney.com/'],
    ['Runway', 'https://runwayml.com/'],
    ['Suno', 'https://suno.com/'],
    ['Replicate', 'https://replicate.com/'],
    ['Groq', 'https://groq.com/'],
  ]),
])

const globalFinance = globalCategory('Finance', [
  globalGroup('Markets', [
    ['Yahoo Finance', 'https://finance.yahoo.com/'],
    ['Bloomberg Markets', 'https://www.bloomberg.com/markets'],
    ['CNBC Markets', 'https://www.cnbc.com/markets/'],
    ['MarketWatch', 'https://www.marketwatch.com/'],
    ['Investing.com', 'https://www.investing.com/'],
    ['TradingView', 'https://www.tradingview.com/'],
  ]),
  globalGroup('Money', [
    ['PayPal', 'https://www.paypal.com/'],
    ['Stripe', 'https://stripe.com/'],
    ['Wise', 'https://wise.com/'],
    ['Coinbase', 'https://www.coinbase.com/'],
    ['CoinMarketCap', 'https://coinmarketcap.com/'],
    ['Morningstar', 'https://www.morningstar.com/'],
  ]),
])

const globalTravel = globalCategory('Travel', [
  globalGroup('Book', [
    ['Booking.com', 'https://www.booking.com/'],
    ['Airbnb', 'https://www.airbnb.com/'],
    ['Expedia', 'https://www.expedia.com/'],
    ['Tripadvisor', 'https://www.tripadvisor.com/'],
    ['Kayak', 'https://www.kayak.com/'],
    ['Skyscanner', 'https://www.skyscanner.com/'],
  ]),
  globalGroup('Local', [
    ['Uber', 'https://www.uber.com/'],
    ['Lyft', 'https://www.lyft.com/'],
    ['Yelp', 'https://www.yelp.com/'],
    ['OpenTable', 'https://www.opentable.com/'],
    ['Weather.com', 'https://weather.com/'],
    ['Time and Date', 'https://www.timeanddate.com/'],
  ]),
])

export const GLOBAL_SEED_SITES: SiteData = {
  schemaVersion: 1,
  categories: [
    globalDaily,
    globalNews,
    globalSocial,
    globalShopping,
    globalEntertainment,
    globalLearning,
    globalDevelopment,
    globalAi,
    globalFinance,
    globalTravel,
  ].map((item, index) => ({
    ...item,
    order: index,
  })),
}

export function seedSitesForLocale(locale: SupportedLocale): SiteData {
  return locale === 'zh-CN' || locale === 'zh-TW'
    ? SEED_SITES
    : GLOBAL_SEED_SITES
}
