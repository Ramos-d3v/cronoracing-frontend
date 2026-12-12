import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { ordersApi, publicApi } from '../../../services/api/client'

const initialForm = {
  athlete_full_name: '',
  athlete_document_cpf: '',
  athlete_birth_date: '',
  athlete_gender: 'M',
  athlete_email: '',
  athlete_phone: '',
  athlete_city: '',
  athlete_state_uf: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  team_name: '',
  shirt_size: 'NONE',
}

function getDefaultGender(value) {
  const gender = String(value || '').toUpperCase()
  return gender === 'F' || gender === 'FEMININO' ? 'F' : 'M'
}

async function getTermsVersion(text, eventId) {
  if (!globalThis.crypto?.subtle) return `v1:${eventId}`
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `sha256:${hash.slice(0, 40)}`
}

function paymentLabel(status) {
  if (status === 'PAID') return 'Pagamento confirmado'
  if (status === 'EXPIRED') return 'PIX expirado'
  if (status === 'CANCELLED') return 'Pedido cancelado'
  if (status === 'REFUNDED') return 'Pagamento reembolsado'
  return 'Aguardando pagamento PIX'
}

export function AthleteCheckoutPage() {
  const { eventId } = useParams()
  const { token, user } = useOutletContext()
  const [event, setEvent] = useState(null)
  const [form, setForm] = useState(() => ({
    ...initialForm,
    athlete_full_name: user.full_name || user.name || '',
    athlete_document_cpf: user.cpf || '',
    athlete_birth_date: user.birth_date || '',
    athlete_gender: getDefaultGender(user.gender),
    athlete_email: user.email || '',
    athlete_phone: user.phone || '',
    athlete_city: user.city || user.endereco?.cidade || '',
    athlete_state_uf: user.state_uf || user.endereco?.estado || '',
    emergency_contact_name: user.emergency_contact_name || '',
    emergency_contact_phone: user.emergency_contact_phone || '',
    team_name: user.team_name || '',
  }))
  const [choice, setChoice] = useState({ distanceId: '', categoryId: '', kitId: '' })
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [order, setOrder] = useState(null)
  const [paymentStatus, setPaymentStatus] = useState('')
  const [requestNumber, setRequestNumber] = useState(0)
  const [status, setStatus] = useState({ loading: true, submitting: false, error: '' })

  useEffect(() => {
    let active = true
    setStatus((current) => ({ ...current, loading: true, error: '' }))
    publicApi.event(eventId).then((data) => {
      if (!active) return
      setEvent(data)
      const firstDistance = data.distances?.[0]
      const firstCategory = data.categories?.find((category) => !category.distance_id || category.distance_id === firstDistance?.id)
      setChoice({
        distanceId: firstDistance?.id || '',
        categoryId: firstCategory?.id || '',
        kitId: data.kits?.[0]?.id || '',
      })
      setStatus({ loading: false, submitting: false, error: '' })
    }).catch((error) => {
      if (active) setStatus({ loading: false, submitting: false, error: error.message })
    })
    return () => { active = false }
  }, [eventId, requestNumber])

  useEffect(() => {
    if (!order?.order_id || paymentStatus && paymentStatus !== 'PENDING') return undefined
    let active = true
    const timer = setInterval(async () => {
      try {
        const result = await ordersApi.status(token, order.order_id)
        if (active) {
          setPaymentStatus(result.order.payment_status)
          setStatus((current) => ({ ...current, error: '' }))
        }
      } catch (error) {
        if (active) setStatus((current) => ({ ...current, error: error.message }))
      }
    }, 5000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [order?.order_id, paymentStatus, token])

  const availableCategories = useMemo(() => (
    (event?.categories || []).filter((category) => !category.distance_id || category.distance_id === choice.distanceId)
  ), [event, choice.distanceId])
  const selectedKit = event?.kits?.find((kit) => kit.id === choice.kitId)
  const termsText = event?.liability_waiver_text || event?.rules_text || ''

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  function updateDistance(distanceId) {
    const firstCategory = (event?.categories || []).find((category) => !category.distance_id || category.distance_id === distanceId)
    setChoice((current) => ({ ...current, distanceId, categoryId: firstCategory?.id || '' }))
  }

  async function submit(eventSubmit) {
    eventSubmit.preventDefault()
    if (!event || !choice.distanceId || !choice.categoryId || !choice.kitId) {
      setStatus((current) => ({ ...current, error: 'Esta prova ainda não tem todas as opções de inscrição configuradas.' }))
      return
    }
    setStatus({ loading: false, submitting: true, error: '' })
    try {
      const liabilityVersion = await getTermsVersion(termsText, event.id)
      const result = await ordersApi.checkoutPix(token, {
        event_id: event.id,
        liability_terms_accepted: acceptedTerms,
        liability_terms_version: liabilityVersion,
        participants: [{
          ...form,
          distance_id: choice.distanceId,
          category_id: choice.categoryId,
          kit_id: choice.kitId,
          shirt_size: selectedKit?.includes_shirt ? form.shirt_size : 'NONE',
        }],
      })
      setOrder(result)
      setPaymentStatus(result.payment?.status || 'PENDING')
      setStatus({ loading: false, submitting: false, error: '' })
    } catch (error) {
      setStatus({ loading: false, submitting: false, error: error.message })
    }
  }

  if (status.loading && !event) return <main className="athlete-page"><p className="athlete-feedback" role="status">Carregando inscrição...</p></main>
  if (!event && status.error) return <main className="athlete-page"><div className="athlete-feedback athlete-feedback-error" role="alert"><p>{status.error}</p><button className="athlete-button" type="button" onClick={() => setRequestNumber((number) => number + 1)}>Tentar novamente</button></div></main>

  if (order) {
    const payment = order.payment || {}
    return (
      <main className="athlete-page athlete-checkout-page">
        <p className="athlete-eyebrow"><span /> INSCRIÇÃO / PAGAMENTO</p>
        <h1>Quase na <em>largada.</em></h1>
        <section className="athlete-payment-card" aria-live="polite">
          <p className="athlete-eyebrow">PEDIDO {order.order_id}</p>
          <h2>{paymentLabel(paymentStatus)}</h2>
          <p>{event.name || event.title} · {Number(order.total_amount || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
          {payment.pix_qr_code_base64 && <img className="athlete-pix-qr" src={`data:image/png;base64,${payment.pix_qr_code_base64}`} alt="QR code para pagamento PIX" />}
          {payment.pix_qr_code && <label className="athlete-pix-code">Código PIX para copiar<textarea readOnly value={payment.pix_qr_code} rows="4" /></label>}
          {!payment.pix_qr_code_base64 && !payment.pix_qr_code && <p className="athlete-feedback">O pedido foi criado, mas o código PIX não foi retornado. Consulte o status ou tente novamente com o organizador.</p>}
          {status.error && <p className="athlete-feedback athlete-feedback-error" role="alert">{status.error}</p>}
          <Link className="athlete-button" to="/atleta/minhas-corridas">Ir para Minhas corridas <b aria-hidden="true">↗</b></Link>
        </section>
      </main>
    )
  }

  return (
    <main className="athlete-page athlete-checkout-page">
      <Link className="athlete-back-link" to={`/eventos/${event.slug || event.id}`}>← Voltar aos detalhes</Link>
      <section className="athlete-intro athlete-checkout-intro">
        <div><p className="athlete-eyebrow"><span /> INSCRIÇÃO / {event.city || 'SUA PRÓXIMA PROVA'}</p><h1>Escolha seu<br /><em>desafio.</em></h1><p className="athlete-lead">{event.name || event.title}</p></div>
        <div className="athlete-intro-mark" aria-hidden="true"><span>PIX</span><strong>INSCRIÇÃO<br />SEGURA</strong><i /></div>
      </section>

      {status.error && <p className="athlete-feedback athlete-feedback-error" role="alert">{status.error}</p>}
      <form className="athlete-checkout-form" onSubmit={submit}>
        <section className="athlete-form-section">
          <div className="athlete-form-heading"><span>01</span><div><p className="athlete-eyebrow">SUA PROVA</p><h2>Monte seu <em>percurso.</em></h2></div></div>
          <label>Distância
            <select required value={choice.distanceId} onChange={(eventChange) => updateDistance(eventChange.target.value)}>
              <option value="">Selecione uma distância</option>
              {(event.distances || []).map((distance) => <option key={distance.id} value={distance.id}>{distance.name}{distance.distance_km ? ` · ${distance.distance_km} km` : ''}</option>)}
            </select>
          </label>
          <label>Categoria
            <select required value={choice.categoryId} onChange={(eventChange) => setChoice((current) => ({ ...current, categoryId: eventChange.target.value }))}>
              <option value="">Selecione uma categoria</option>
              {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label>Kit
            <select required value={choice.kitId} onChange={(eventChange) => setChoice((current) => ({ ...current, kitId: eventChange.target.value }))}>
              <option value="">Selecione um kit</option>
              {(event.kits || []).map((kit) => <option key={kit.id} value={kit.id}>{kit.name} · {Number(kit.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</option>)}
            </select>
          </label>
          {selectedKit?.includes_shirt && (
            <label>Tamanho da camiseta
              <select required value={form.shirt_size} onChange={(eventChange) => updateField('shirt_size', eventChange.target.value)}>
                <option value="">Selecione um tamanho</option>
                {(selectedKit.available_shirt_sizes || []).map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
          )}
        </section>

        <section className="athlete-form-section">
          <div className="athlete-form-heading"><span>02</span><div><p className="athlete-eyebrow">DADOS DO ATLETA</p><h2>Confirme seus <em>dados.</em></h2></div></div>
          <div className="athlete-form-grid">
            <label className="athlete-field-wide">Nome completo<input required maxLength="180" value={form.athlete_full_name} onChange={(eventChange) => updateField('athlete_full_name', eventChange.target.value)} /></label>
            <label>CPF<input required maxLength="14" value={form.athlete_document_cpf} onChange={(eventChange) => updateField('athlete_document_cpf', eventChange.target.value)} /></label>
            <label>Nascimento<input required type="date" value={form.athlete_birth_date} onChange={(eventChange) => updateField('athlete_birth_date', eventChange.target.value)} /></label>
            <label>Gênero
              <select value={form.athlete_gender} onChange={(eventChange) => updateField('athlete_gender', eventChange.target.value)}>
                <option value="M">Masculino</option><option value="F">Feminino</option>
              </select>
            </label>
            <label>E-mail<input required type="email" maxLength="180" value={form.athlete_email} onChange={(eventChange) => updateField('athlete_email', eventChange.target.value)} /></label>
            <label>Telefone<input required maxLength="20" value={form.athlete_phone} onChange={(eventChange) => updateField('athlete_phone', eventChange.target.value)} /></label>
            <label>Cidade<input required maxLength="100" value={form.athlete_city} onChange={(eventChange) => updateField('athlete_city', eventChange.target.value)} /></label>
            <label>Estado (UF)<input required minLength="2" maxLength="2" value={form.athlete_state_uf} onChange={(eventChange) => updateField('athlete_state_uf', eventChange.target.value.toUpperCase())} /></label>
            <label>Contato de emergência<input required maxLength="150" value={form.emergency_contact_name} onChange={(eventChange) => updateField('emergency_contact_name', eventChange.target.value)} /></label>
            <label>Telefone de emergência<input required maxLength="20" value={form.emergency_contact_phone} onChange={(eventChange) => updateField('emergency_contact_phone', eventChange.target.value)} /></label>
            <label className="athlete-field-wide">Equipe <span className="athlete-optional">(opcional)</span><input maxLength="120" value={form.team_name} onChange={(eventChange) => updateField('team_name', eventChange.target.value)} /></label>
          </div>
        </section>

        <section className="athlete-form-section">
          <div className="athlete-form-heading"><span>03</span><div><p className="athlete-eyebrow">RESPONSABILIDADE</p><h2>Leia antes da <em>largada.</em></h2></div></div>
          <div className="athlete-terms-copy">{termsText || 'A organização não disponibilizou um regulamento adicional para esta prova.'}</div>
          <label className="athlete-terms-check"><input type="checkbox" required checked={acceptedTerms} onChange={(eventChange) => setAcceptedTerms(eventChange.target.checked)} /><span>Li e aceito os termos de responsabilidade e o regulamento desta prova.</span></label>
        </section>

        <div className="athlete-checkout-submit">
          <div><span className="athlete-eyebrow">VALOR DO KIT</span><strong>{selectedKit ? Number(selectedKit.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'}</strong></div>
          <button type="submit" className="athlete-button" disabled={status.submitting || !acceptedTerms}>
            {status.submitting ? 'Gerando PIX...' : 'Continuar para PIX'} <b aria-hidden="true">↗</b>
          </button>
        </div>
      </form>
    </main>
  )
}
