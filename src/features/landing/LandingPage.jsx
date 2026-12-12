import { useEffect, useState } from 'react'
import { publicApi } from '../../services/api/client'
import { AboutSection } from './components/AboutSection'
import { EventsGrid } from './components/EventsGrid'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { HeroSection } from './components/HeroSection'

export function LandingPage({ onAuth, onEvent, user, onLogout }) {
  const [events, setEvents] = useState([])
  const [requestNumber, setRequestNumber] = useState(0)
  const [status, setStatus] = useState({ loading: true, error: '' })

  useEffect(() => {
    let active = true
    publicApi.showcase().then((data) => {
      if (active) {
        setEvents(data?.upcoming_events || [])
        setStatus({ loading: false, error: '' })
      }
    }).catch(() => {
      if (active) {
        setStatus({ loading: false, error: 'Não foi possível carregar os eventos. Verifique a conexão e tente novamente.' })
      }
    })
    return () => { active = false }
  }, [requestNumber])

  function retry() {
    setStatus({ loading: true, error: '' })
    setRequestNumber((number) => number + 1)
  }

  return (
    <>
      <Header onAuth={onAuth} user={user} onLogout={onLogout} />
      <main>
        <HeroSection onAuth={onAuth} />
        <EventsGrid events={events} loading={status.loading} error={status.error} onRetry={retry} onEvent={onEvent} />
        <AboutSection />
      </main>
      <Footer />
    </>
  )
}
