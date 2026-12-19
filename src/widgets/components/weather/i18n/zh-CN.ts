export default {
  meta: { title: '天气', description: '查看当前天气、预报和生活指数' },
  fields: { city: '切换城市', cityPlaceholder: '输入城市，如杭州' },
  actions: { confirm: '确定', useLocation: '使用当前位置', refresh: '刷新天气', retry: '重试' },
  states: { locating: '定位中…', cityChanged: '已切换到 {city}', locationUnavailable: '无法获取当前位置，请手动选择城市', locationFailed: '定位失败，请允许定位权限或手动选择城市', updated: '{time} 更新', loadFailed: '天气加载失败，请检查城市或 API 设置' },
  labels: { high: '最高', low: '最低', currentWeather: '实时天气', air: '空气', sunrise: '日出', sunset: '日落' },
  metrics: { humidity: '湿度', wind: '风力', pressure: '气压 hPa', airQuality: '空气质量' },
  units: { level: '级', hour: '时' },
  days: { today: '今天', tomorrow: '明天', dayAfterTomorrow: '后天' },
  cities: { city1: '北京', city2: '上海', city3: '广州', city4: '深圳', city5: '杭州', city6: '成都', city7: '武汉', city8: '西安', city9: '南京', city10: '重庆' },
} as const
