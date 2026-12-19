export default {
  meta: { title: 'Weather', description: 'See current weather, forecasts, and lifestyle indices' },
  fields: { city: 'Change city', cityPlaceholder: 'Enter a city, such as Hangzhou' },
  actions: { confirm: 'Apply', useLocation: 'Use current location', refresh: 'Refresh weather', retry: 'Retry' },
  states: { locating: 'Locating…', cityChanged: 'Switched to {city}', locationUnavailable: 'Could not get your location. Choose a city manually.', locationFailed: 'Location failed. Allow access or choose a city manually.', updated: 'Updated {time}', loadFailed: 'Weather failed to load. Check the city or API settings.' },
  labels: { high: 'High', low: 'Low', currentWeather: 'Current weather', air: 'Air', sunrise: 'Sunrise', sunset: 'Sunset' },
  metrics: { humidity: 'Humidity', wind: 'Wind', pressure: 'Pressure hPa', airQuality: 'Air quality' },
  units: { level: 'level', hour: 'h' },
  days: { today: 'Today', tomorrow: 'Tomorrow', dayAfterTomorrow: 'The day after tomorrow' },
  cities: { city1: 'Beijing', city2: 'Shanghai', city3: 'Guangzhou', city4: 'Shenzhen', city5: 'Hangzhou', city6: 'Chengdu', city7: 'Wuhan', city8: 'Xi’an', city9: 'Nanjing', city10: 'Chongqing' },
} as const
