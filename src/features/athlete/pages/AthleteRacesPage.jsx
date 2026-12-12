import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { athleteApi } from '../../../services/api/client'
import { splitAthleteRegistrations } from '../athlete-data'

function formatDate(value) {
  if (!value) return 'Data a definir'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? 'Data a definir' : date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
}

function statusLabel(registrationStatus, paymentStatus) {
  if (registrationStatus === 'CANCELLED' || paymentStatus === 'CANCELLED') return 'Cancelada'
  if (paymentStatus === 'EXPIRED') return 'PIX expirado'
  if (paymentStatus === 'REFUNDED') return 'Reembolsada'
  if (paymentStatus === 'PENDING') return 'Aguardando PIX'
  if (registrationStatus === 'CONFIRMED' && paymentStatus === 'PAID') return 'Confirmada'
  if (registrationStatus === 'DNS') return 'Não compareceu'
  if (registrationStatus === 'DNF') return 'Não concluiu'
  return registrationStatus || paymentStatus || 'Em processamento'
}

function RegistrationCard({ registration }) {
  return (
    <article className="athlete-registration-card">
      <div className="athlete-registration-date">
        <span>{formatDate(registration.event_date)}</span>
        <i className={`athlete-status-dot ${registration.payment_status === 'PAID' ? 'is-paid' : ''}`} />
      </div>
      <div className="athlete-registration-main">
        <p className="athlete-event-location">{[registration.city, registration.state_uf].filter(Boolean).join(' · ')}</p>
        <h3>{registration.event_title}</h3>
        <p>{[registration.distance_name, registration.category_name].filter(Boolean).join(' / ')}</p>
      </div>
      <div className="athlete-registration-state">
        <span>{statusLabel(registration.registration_status, registration.payment_status)}</span>
        <Link to={`/eventos/${registration.event_id}`}>Detalhes <b aria-hidden="true">↗</b></Link>
      </div>
    </article>
  )
}

export function AthleteRacesPage() {
  const { token } = useOutletContext()
  const [registrations, setRegistrations] = useState([])
  const [requestNumber, setRequestNumber] = useState(0)
  const [status, setStatus] = useState({ loading: true, error: '' })

  useEffect(() => {
    let active = true
    athleteApi.registrations(token).then((data) => {
      if (!active) return
      setRegistrations(data.registrations || [])
      setStatus({ loading: false, error: '' })
    }).catch((error) => {
      if (active) setStatus({ loading: false, error: error.message })
    })
    return () => { active = false }
  }, [requestNumber, token])

  const groups = useMemo(() => splitAthleteRegistrations(registrations), [registrations])
  function retry() {
    setStatus({ loading: true, error: '' })
    setRequestNumber((number) => number + 1)
  }

  return (
    <main className="athlete-page">
      <section className="athlete-intro athlete-races-intro">
        <div>
          <p className="athlete-eyebrow"><span /> CRONORACING / SUA JORNADA</p>
          <h1>Corridas que<br /><em>já têm seu nome.</em></h1>
          <p className="athlete-lead">Acompanhe suas inscrições e o próximo desafio, tudo em um só lugar.</p>
        </div>
        <div className="athlete-intro-mark" aria-hidden="true"><span>{String(registrations.length).padStart(2, '0')}</span><strong>SEU<br />HISTÓRICO</strong><i /></div>
      </section>

      {status.loading && <p className="athlete-feedback" role="status">Buscando suas corridas...</p>}
      {status.error && <div className="athlete-feedback athlete-feedback-error" role="alert"><p>{status.error}</p><button type="button" className="athlete-button" onClick={retry}>Tentar novamente</button></div>}
      {!status.loading && !status.error && registrations.length === 0 && (
        <div className="athlete-empty athlete-empty-large">
          <span className="athlete-empty-index">00</span>
          <div><p className="athlete-eyebrow">PRIMEIRA LARGADA</p><h2>Seu próximo capítulo<br />começa com uma prova.</h2><p>Quando você se inscrever em uma corrida, ela vai aparecer aqui.</p><Link className="athlete-button" to="/atleta/provas">Explorar provas <b aria-hidden="true">↗</b></Link></div>
        </div>
      )}
      {!status.loading && !status.error && registrations.length > 0 && (
        <div className="athlete-races-groups">
          <section aria-labelledby="upcoming-races-title">
            <div className="athlete-section-heading athlete-races-heading"><div><p className="athlete-eyebrow">O QUE VEM AÍ</p><h2 id="upcoming-races-title">Próximas <em>corridas.</em></h2></div><span className="athlete-result-count">{String(groups.upcoming.length).padStart(2, '0')}</span></div>
            {groups.upcoming.length > 0 ? groups.upcoming.map((registration) => <RegistrationCard key={registration.id} registration={registration} />) : <p className="athlete-feedback">Nenhuma inscrição futura.</p>}
          </section>
          <section aria-labelledby="past-races-title">
            <div className="athlete-section-heading athlete-races-heading"><div><p className="athlete-eyebrow">SEU CAMINHO ATÉ AQUI</p><h2 id="past-races-title">Corridas <em>passadas.</em></h2></div><span className="athlete-result-count">{String(groups.past.length).padStart(2, '0')}</span></div>
            {groups.past.length > 0 ? groups.past.map((registration) => <RegistrationCard key={registration.id} registration={registration} />) : <p className="athlete-feedback">Suas provas concluídas vão aparecer aqui.</p>}
          </section>
        </div>
      )}
    </main>
  )
}
