import test from 'node:test'
import assert from 'node:assert/strict'
import { filterAthleteEvents, splitAthleteRegistrations } from '../src/features/athlete/athlete-data.js'

test('filters events by category and search text without mutating the source list', () => {
  const events = [
    { title: 'Trail da Serra', categories: ['Trail', 'Adulto'] },
    { title: 'Volta da Cidade', categories: ['Rua', 'Adulto'] },
  ]

  const filtered = filterAthleteEvents(events, { category: 'trail', search: 'serra' })

  assert.deepEqual(filtered.map((event) => event.title), ['Trail da Serra'])
  assert.equal(events.length, 2)
})

test('splits registrations by event date and orders upcoming first and past newest first', () => {
  const registrations = [
    { id: 'past-old', event_date: '2025-01-01' },
    { id: 'future-late', event_date: '2027-01-01' },
    { id: 'past-new', event_date: '2026-03-01' },
    { id: 'future-soon', event_date: '2026-12-20' },
  ]

  const result = splitAthleteRegistrations(registrations, '2026-12-12')

  assert.deepEqual(result.upcoming.map((item) => item.id), ['future-soon', 'future-late'])
  assert.deepEqual(result.past.map((item) => item.id), ['past-new', 'past-old'])
})
