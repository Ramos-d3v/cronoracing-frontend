import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { publicApi } from '../../../services/api/client'
import { filterAthleteEvents } from '../athlete-data'

function formatEventDate(value) {
  if (!value) return 'Data a definir'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? 'Data a definir' : date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function AthleteExplorePage() {
  const [events, setEvents] = useState([])
  const [filters, setFilters] = useState({ category: '', search: '' })
  const [requestNumber, setRequestNumber] = useState(0)
  const [status, setStatus] = useState({ loading: true, error: '' })

  useEffect(() => {
    let active = true
    publicApi.showcase().then((data) => {
      if (!active) return
      setEvents(data.upcoming_events || [])
      setStatus({ loading: false, error: '' })
    }).catch((error) => {
      if (active) setStatus({ loading: false, error: error.message })
    })
    return () => { active = false }
  }, [requestNumber])

  const categories = useMemo(() => [...new Set(events.flatMap((event) => (
    Array.isArray(event.categories) ? event.categories.map((category) => typeof category === 'string' ? category : category.name) : []
  )).filter(Boolean))].sort((left, right) => left.localeCompare(right, 'pt-BR')), [events])
  const visibleEvents = useMemo(() => filterAthleteEvents(events, filters), [events, filters])

  function retry() {
    setStatus({ loading: true, error: '' })
    setRequestNumber((number) => number + 1)
  }

  return (
    <main className="athlete-page">
      <section className="athlete-intro">
        <div>
          <p className="athlete-eyebrow"><span /> CRONORACING / EXPLORAR PROVAS</p>
          <h1>Sua próxima<br /><em>largada começa aqui.</em></h1>
          <p className="athlete-lead">Encontre uma prova, escolha seu desafio e faça sua inscrição no mesmo lugar.</p>
        </div>
        <div className="athlete-intro-mark" aria-hidden="true">
          <span>01</span>
          <strong>ESCOLHA<br />O SEU RITMO</strong>
          <i />
        </div>
      </section>

      <section className="athlete-discover" aria-labelledby="events-heading">
        <div className="athlete-section-heading">
          <div>
            <p className="athlete-eyebrow">CALENDÁRIO ABERTO</p>
            <h2 id="events-heading">Explorar <em>provas.</em></h2>
          </div>
          <span className="athlete-result-count">{status.loading ? 'BUSCANDO' : `${visibleEvents.length} PROVAS`}</span>
        </div>

        <div className="athlete-filters">
          <label>
            <span className="sr-only">Buscar prova, cidade ou categoria</span>
            <input
              type="search"
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
              placeholder="Buscar prova, cidade ou categoria"
            />
          </label>
          <label>
            <span className="sr-only">Filtrar por categoria</span>
            <select value={filters.category} onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}>
              <option value="">Todas as categorias</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
        </div>

        {status.loading && <p className="athlete-feedback" role="status">Carregando provas publicadas...</p>}
        {status.error && (
          <div className="athlete-feedback athlete-feedback-error" role="alert">
            <p>{status.error}</p>
            <button type="button" className="athlete-button" onClick={retry}>Tentar novamente</button>
          </div>
        )}
        {!status.loading && !status.error && events.length === 0 && (
          <div className="athlete-empty">
            <span className="athlete-empty-index">00</span>
            <div><h3>Nenhuma prova publicada agora.</h3><p>Volte em breve para descobrir novos desafios.</p></div>
          </div>
        )}
        {!status.loading && !status.error && events.length > 0 && visibleEvents.length === 0 && (
          <div className="athlete-empty">
            <span className="athlete-empty-index">—</span>
            <div><h3>Nenhuma prova encontrada.</h3><p>Altere a busca ou escolha outra categoria.</p></div>
          </div>
        )}
        {!status.loading && !status.error && visibleEvents.length > 0 && (
          <div className="athlete-event-grid">
            {visibleEvents.map((event, index) => {
              const eventCategories = Array.isArray(event.categories) ? event.categories : []
              return (
                <Link
                  className="athlete-event-card"
                  key={event.id}
                  to={`/eventos/${event.slug || event.id}`}
                  state={{ event }}
                >
                  <div className="athlete-event-visual" style={event.banner_url ? { backgroundImage: `linear-gradient(180deg, transparent 30%, rgba(12, 14, 12, .68)), url("${event.banner_url}")` } : undefined}>
                    <span className="athlete-card-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="athlete-event-date">{formatEventDate(event.event_date)}</span>
                  </div>
                  <div className="athlete-event-content">
                    <p className="athlete-event-location">{[event.city, event.state_uf].filter(Boolean).join(' · ') || 'Local a definir'}</p>
                    <h3>{event.title || event.name}</h3>
                    <div className="athlete-category-list">
                      {eventCategories.slice(0, 3).map((category) => {
                        const label = typeof category === 'string' ? category : category.name
                        return <span key={label}>{label}</span>
                      })}
                      {eventCategories.length === 0 && <span>Categorias no evento</span>}
                    </div>
                    <span className="athlete-card-link">Ver prova <b aria-hidden="true">↗</b></span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
