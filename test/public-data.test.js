import test from 'node:test'
import assert from 'node:assert/strict'
import {
  filterAndSortResults,
  getDistanceSupplement,
  normalizeEventDetails,
  normalizeResults,
  normalizeShowcase,
} from '../src/services/api/public-data.js'

test('normalizes database showcase events for the event cards', () => {
  const result = normalizeShowcase({
    upcoming_events: [{
      id: 'event-1',
      title: 'Corrida de demonstração',
      location_address: 'Parque Central',
      distances: [{ id: 'distance-1', name: '5 km' }],
    }],
  })

  assert.equal(result.upcoming_events[0].name, 'Corrida de demonstração')
  assert.equal(result.upcoming_events[0].location_address, 'Parque Central')
  assert.deepEqual(result.upcoming_events[0].distances, [{ id: 'distance-1', name: '5 km' }])
})

test('normalizes the event detail envelope without losing database modalities', () => {
  const result = normalizeEventDetails({
    event: { id: 'event-1', title: 'Corrida de demonstração' },
    distances: [{ id: 'distance-1', name: '5 km', distance_km: '5.00' }],
    categories: [],
    kits: [],
  })

  assert.equal(result.id, 'event-1')
  assert.equal(result.name, 'Corrida de demonstração')
  assert.deepEqual(result.distances, [{ id: 'distance-1', name: '5 km', distance_km: '5.00' }])
})

test('does not repeat a numeric distance already present in its name', () => {
  assert.equal(getDistanceSupplement({ name: '5 km', distance_km: '5.00' }), '')
  assert.equal(getDistanceSupplement({ name: 'Percurso curto', distance_km: '2.50' }), '2.50 km')
})

test('normalizes database result rows and category button keys for the results page', () => {
  const result = normalizeResults({
    ranking_general: [{
      bib_number: 101,
      athlete_name: 'Atleta de demonstração',
      category_name: 'Feminino',
      gross_time: '00:24:18',
      rank_general: 1,
      rank_category: 1,
    }],
    available_category_buttons: [{ key: 'Feminino', label: 'Feminino' }],
    last_updated_at: '2026-12-12T20:00:00.000Z',
  })

  assert.equal(result.records[0].name, 'Atleta de demonstração')
  assert.equal(result.records[0].finish_time, '00:24:18')
  assert.equal(result.available_category_buttons[0].code, 'Feminino')
  assert.equal(result.available_category_buttons[0].label, 'Feminino')
  assert.equal(result.last_updated_at, '2026-12-12T20:00:00.000Z')
})

test('filters and sorts actual database rows for general and named result categories', () => {
  const records = [
    { name: 'Segundo', category_name: 'Feminino', rank_general: 2, rank_category: 2 },
    { name: 'Geral', category_name: 'Feminino', rank_general: 1, rank_category: null },
    { name: 'Primeiro', category_name: 'Feminino', rank_general: 3, rank_category: 1 },
  ]

  assert.deepEqual(filterAndSortResults(records, 'CATEGORY_GENERAL').map((record) => record.name), ['Geral'])
  assert.deepEqual(filterAndSortResults(records, 'Feminino').map((record) => record.name), ['Primeiro', 'Segundo'])
  assert.deepEqual(filterAndSortResults(records, 'ALL_RANKING_GENERAL').map((record) => record.name), ['Geral', 'Segundo', 'Primeiro'])
})
