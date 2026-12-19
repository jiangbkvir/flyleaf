export default {
  meta: { title: 'Unit Converter', description: 'Convert length, weight, temperature, area, and data' },
  categories: { length: 'Length', weight: 'Weight', area: 'Area', data: 'Data', temp: 'Temperature' },
  units: { m: 'Meters', km: 'Kilometers', cm: 'Centimeters', mm: 'Millimeters', inch: 'Inches', foot: 'Feet', mile: 'Miles', chi: 'Chi (China)', kg: 'Kilograms', g: 'Grams', jin: 'Jin (500 g)', liang: 'Liang (50 g)', ton: 'Tonnes', lb: 'Pounds', oz: 'Ounces', sqm: 'Square meters', mu: 'Mu (China)', hectare: 'Hectares', sqkm: 'Square kilometers', sqft: 'Square feet', b: 'B', kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB', c: 'Celsius', f: 'Fahrenheit', k: 'Kelvin' },
  from: 'From', to: 'To', value: 'Value to convert',
} as const
