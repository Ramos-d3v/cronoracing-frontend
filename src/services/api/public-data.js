function normalizeEvent(event = {}) {
  return {
    ...event,
    name: event.name || event.title || '',
    distances: Array.isArray(event.distances) ? event.distances : [],
  }
}

function requirePayload(data, endpoint) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`Resposta inválida da API para ${endpoint}.`)
  }
  return data
}

export function normalizeShowcase(data) {
  const payload = requirePayload(data, 'eventos')
  return {
    ...payload,
    featured_events: Array.isArray(payload.featured_events) ? payload.featured_events.map(normalizeEvent) : [],
    upcoming_events: Array.isArray(payload.upcoming_events) ? payload.upcoming_events.map(normalizeEvent) : [],
  }
}

export function normalizeEventDetails(data) {
  const payload = requirePayload(data, 'detalhes do evento')
  const event = payload.event && typeof payload.event === 'object' ? payload.event : payload
  const normalizedEvent = normalizeEvent(event)
  return {
    ...normalizedEvent,
    distances: Array.isArray(payload.distances) ? payload.distances : normalizedEvent.distances,
    categories: Array.isArray(payload.categories) ? payload.categories : [],
    kits: Array.isArray(payload.kits) ? payload.kits : [],
  }
}

export function normalizeResults(data) {
  const payload = requirePayload(data, 'resultados')
  const rows = payload.ranking_general || payload.records || payload.results || []
  const records = Array.isArray(rows) ? rows.map((record) => ({
    ...record,
    id: record.id || `${record.distance_name || ''}-${record.bib_number || record.athlete_name || record.name || ''}`,
    name: record.name || record.athlete_name || record.participant_name || '',
    finish_time: record.finish_time || record.gross_time || record.time || '',
  })) : []
  const buttons = Array.isArray(payload.available_category_buttons) ? payload.available_category_buttons : []

  return {
    ...payload,
    records,
    available_category_buttons: buttons.map((item) => {
      if (typeof item === 'string') return { code: item, label: item }
      const code = item.code || item.key || item.value || item.name || ''
      return { ...item, code, label: item.label || item.name || code }
    }),
  }
}

export function filterAndSortResults(records, category) {
  const filtered = records.filter((record) => {
    if (category === 'CATEGORY_GENERAL') return record.rank_category === null
    if (category === 'ALL_RANKING_GENERAL') return true
    return record.category_name === category && record.rank_category !== null
  })

  return filtered.sort((left, right) => {
    const rank = category === 'ALL_RANKING_GENERAL' || category === 'CATEGORY_GENERAL'
      ? 'rank_general'
      : 'rank_category'
    return (left[rank] ?? Number.MAX_SAFE_INTEGER) - (right[rank] ?? Number.MAX_SAFE_INTEGER)
  })
}

export function getDistanceSupplement(distance) {
  const label = String(distance?.name || distance?.label || '')
  if (!distance?.distance_km || /\bkm\b/i.test(label)) return ''
  return `${distance.distance_km} km`
}
