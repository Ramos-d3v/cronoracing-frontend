import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'

const inputClass = 'min-h-12 w-full rounded-sm border border-zinc-300 bg-white px-3.5 py-3 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/15'

export function PasswordRecoveryPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  function submit(event) {
    event.preventDefault()
    setMessage('A recuperação por e-mail ainda não está disponível. Nenhum código foi enviado.')
  }

  return (
    <AuthLayout
      compact
      eyebrow="Recuperação de acesso"
      title="Vamos recuperar sua senha."
      description="Informe o e-mail associado à sua conta para iniciar a recuperação."
    >
      <form className="border border-zinc-200 bg-white p-6 sm:p-9" onSubmit={submit}>
        <div className="grid gap-5">
          <label className="grid gap-2 text-sm font-bold text-zinc-800" htmlFor="recovery-email">
            E-mail cadastrado
            <input
              className={inputClass}
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <p className="m-0 border-l-2 border-amber-500 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
            A verificação por e-mail ainda não está ativada. Nenhuma mensagem será enviada nesta versão.
          </p>
          {message && (
            <p className="m-0 border-l-2 border-red-600 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="status">
              {message}
            </p>
          )}
          <button
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-red-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-red-700"
            type="submit"
          >
            Solicitar recuperação
          </button>
        </div>
        <p className="mb-0 mt-6 text-center text-sm text-zinc-600">
          Lembrou sua senha?{' '}
          <Link className="font-bold text-red-700 underline decoration-red-300 underline-offset-4 hover:text-red-800" to="/login">
            Voltar para entrar
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
