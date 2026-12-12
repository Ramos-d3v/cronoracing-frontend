function normalizedText(value) {
  return String(value || '').trim().toLocaleLowerCase('pt-BR')
}

export function filterAthleteEvents(events, { category = '', search = '' } = {}) {
  const wantedCategory = normalizedText(category)
  const wantedSearch = normalizedText(search)
  return events.filter((event) => {
    const categories = Array.isArray(event.categories) ? event.categories : []
    const matchesCategory = !wantedCategory
      || categories.some((item) => normalizedText(typeof item === 'string' ? item : item.name) === wantedCategory)
    const searchableText = [event.title, event.name, event.city, event.state_uf, ...categories]
      .map((item) => normalizedText(typeof item === 'string' ? item : item?.name))
      .join(' ')
    return matchesCategory && (!wantedSearch || searchableText.includes(wantedSearch))
  })
}

export function splitAthleteRegistrations(registrations, today = new Date().toISOString().slice(0, 10)) {
  const upcoming = registrations.filter((item) => !item.event_date || item.event_date >= today)
  const past = registrations.filter((item) => item.event_date && item.event_date < today)

  upcoming.sort((left, right) => {
    if (!left.event_date) return 1
    if (!right.event_date) return -1
    return left.event_date.localeCompare(right.event_date)
  })
  past.sort((left, right) => right.event_date.localeCompare(left.event_date))

  return { upcoming, past }
}
