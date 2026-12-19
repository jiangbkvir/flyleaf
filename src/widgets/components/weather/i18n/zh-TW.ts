export default {
  meta: { title: '天氣', description: '查看目前天氣、預報與生活指數' },
  fields: { city: '切換城市', cityPlaceholder: '輸入城市，例如杭州' },
  actions: { confirm: '確定', useLocation: '使用目前位置', refresh: '重新整理天氣', retry: '重試' },
  states: { locating: '定位中…', cityChanged: '已切換到 {city}', locationUnavailable: '無法取得目前位置，請手動選擇城市', locationFailed: '定位失敗，請允許定位權限或手動選擇城市', updated: '{time} 更新', loadFailed: '天氣載入失敗，請檢查城市或 API 設定' },
  labels: { high: '最高', low: '最低', currentWeather: '即時天氣', air: '空氣', sunrise: '日出', sunset: '日落' },
  metrics: { humidity: '濕度', wind: '風力', pressure: '氣壓 hPa', airQuality: '空氣品質' },
  units: { level: '級', hour: '時' },
  days: { today: '今天', tomorrow: '明天', dayAfterTomorrow: '後天' },
  cities: { city1: '北京', city2: '上海', city3: '廣州', city4: '深圳', city5: '杭州', city6: '成都', city7: '武漢', city8: '西安', city9: '南京', city10: '重慶' },
} as const
