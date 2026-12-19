export default {
  meta: { title: 'World Clock', description: 'See local times and time differences across cities' },
  views: { focus: 'Focus', list: 'List' },
  status: { cities: '{count} cities · Live', updated: '{count} cities · Live updates', unavailable: 'Time unavailable', local: 'Local', today: 'Today', tomorrow: 'Tomorrow', yesterday: 'Yesterday', day: '{count} days', dayPositive: '+{count} days', am: 'AM', pm: 'PM' },
  actions: { previous: 'Previous city', next: 'Next city', all: 'All cities' },
  cities: { beijing: { name: 'Beijing', country: 'China' }, tokyo: { name: 'Tokyo', country: 'Japan' }, london: { name: 'London', country: 'United Kingdom' }, 'new-york': { name: 'New York', country: 'United States' }, 'los-angeles': { name: 'Los Angeles', country: 'United States' }, sydney: { name: 'Sydney', country: 'Australia' }, paris: { name: 'Paris', country: 'France' }, dubai: { name: 'Dubai', country: 'United Arab Emirates' } },
} as const
