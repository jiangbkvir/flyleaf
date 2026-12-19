export default {
  meta: { title: '天気', description: '現在の天気、予報、生活指数を確認' },
  fields: { city: '都市を変更', cityPlaceholder: '都市を入力（例：杭州）' },
  actions: { confirm: '決定', useLocation: '現在地を使用', refresh: '天気を更新', retry: '再試行' },
  states: { locating: '位置情報を取得中…', cityChanged: '{city} に切り替えました', locationUnavailable: '現在地を取得できません。都市を手動で選択してください', locationFailed: '位置情報を取得できません。権限を許可するか都市を選択してください', updated: '{time} 更新', loadFailed: '天気を読み込めません。都市または API 設定を確認してください' },
  labels: { high: '最高', low: '最低', currentWeather: '現在の天気', air: '空気', sunrise: '日の出', sunset: '日没' },
  metrics: { humidity: '湿度', wind: '風', pressure: '気圧 hPa', airQuality: '空気質' },
  units: { level: '級', hour: '時' },
  days: { today: '今日', tomorrow: '明日', dayAfterTomorrow: '明後日' },
  cities: { city1: '北京', city2: '上海', city3: '広州', city4: '深圳', city5: '杭州', city6: '成都', city7: '武漢', city8: '西安', city9: '南京', city10: '重慶' },
} as const
