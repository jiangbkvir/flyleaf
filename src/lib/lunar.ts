const LUNAR_DAYS = [
  '初一',
  '初二',
  '初三',
  '初四',
  '初五',
  '初六',
  '初七',
  '初八',
  '初九',
  '初十',
  '十一',
  '十二',
  '十三',
  '十四',
  '十五',
  '十六',
  '十七',
  '十八',
  '十九',
  '二十',
  '廿一',
  '廿二',
  '廿三',
  '廿四',
  '廿五',
  '廿六',
  '廿七',
  '廿八',
  '廿九',
  '三十',
]

let formatter: Intl.DateTimeFormat | null = null

function getFormatter() {
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
  return formatter
}

export function lunarDateText(date: Date): string {
  try {
    const parts = getFormatter().formatToParts(date)
    const findPart = (type: string) =>
      parts.find((part) => (part.type as string) === type)?.value
    const yearName = findPart('yearName')
    const month = findPart('month')
    const rawDay = findPart('day')
    if (!month || !rawDay) return ''
    const dayNumber = Number(rawDay)
    const day =
      Number.isInteger(dayNumber) && dayNumber >= 1 && dayNumber <= LUNAR_DAYS.length
        ? LUNAR_DAYS[dayNumber - 1]
        : rawDay
    return `${yearName ? `${yearName}年 ` : ''}${month}${day}`
  } catch {
    return ''
  }
}
