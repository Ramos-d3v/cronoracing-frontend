import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../../../services/api/client'
import { AuthLayout, PasswordVisibilityIcon } from '../components/AuthLayout'

const inputClass = 'min-h-12 w-full rounded-sm border border-zinc-300 bg-white px-3.5 py-3 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/15'
const GENERIC_REQUEST_MESSAGE = 'Se houver uma conta com este e-mail, você receberá um código em breve.'
const RESET_SUCCESS_MESSAGE = 'Senha redefinida com sucesso.'

function isValidPassword(password) {
  return password.length >= 8 && password.length <= 128
    && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password)
}

export function PasswordRecoveryPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [step, setStep] = useState('email')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resendSeconds, setResendSeconds] = useState(0)

  useEffect(() => {
    if (resendSeconds <= 0) return undefined
    const timer = setTimeout(() => setResendSeconds((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => clearTimeout(timer)
  }, [resendSeconds])

  async function submitRequest(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      await authApi.requestPasswordReset(email.trim().toLowerCase())
      setStep('code')
      setResendSeconds(60)
      setMessage(GENERIC_REQUEST_MESSAGE)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  async function resendCode() {
    setError('')
    setMessage('')
    setLoading(true)
    try {
      await authApi.requestPasswordReset(email.trim().toLowerCase())
      setCode('')
      setResendSeconds(60)
      setMessage(GENERIC_REQUEST_MESSAGE)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  async function submitConfirmation(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!isValidPassword(password)) {
      setError('Use uma senha de 8 a 128 caracteres, com letra maiúscula, minúscula e número.')
      return
    }
    if (password !== passwordConfirmation) {
      setError('As senhas não conferem.')
      return
    }

    setLoading(true)
    try {
      await authApi.confirmPasswordReset({
        email: email.trim().toLowerCase(),
        code,
        new_password: password,
      })
      setEmail('')
      setCode('')
      setPassword('')
      setPasswordConfirmation('')
      setStep('success')
      setMessage(RESET_SUCCESS_MESSAGE)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  function returnToEmailStep() {
    setStep('email')
    setCode('')
    setPassword('')
    setPasswordConfirmation('')
    setError('')
    setMessage('')
  }

  return (
    <AuthLayout
      compact
      eyebrow="Recuperação de acesso"
      title={step === 'success' ? 'Acesso recuperado.' : 'Vamos recuperar sua senha.'}
      description={step === 'success'
        ? 'Sua nova senha já está ativa. Entre novamente para acessar sua conta.'
        : step === 'code'
          ? 'Informe o código recebido e escolha uma nova senha para sua conta.'
          : 'Informe o e-mail associado à sua conta para iniciar a recuperação.'}
    >
      <section className="border border-zinc-200 bg-white p-6 sm:p-9" aria-busy={loading}>
        {step === 'email' && (
          <form className="grid gap-5" onSubmit={submitRequest}>
            <label className="grid gap-2 text-sm font-bold text-zinc-800" htmlFor="recovery-email">
              E-mail cadastrado
              <input
                className={inputClass}
                id="recovery-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={180}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <p className="m-0 text-sm leading-6 text-zinc-600">
              Se houver uma conta com este endereço, enviaremos as instruções para redefinir sua senha.
            </p>
            {message && <p className="m-0 border-l-2 border-emerald-600 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900" role="status">{message}</p>}
            {error && <p className="m-0 border-l-2 border-red-600 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">{error}</p>}
            <button
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-red-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={loading}
            >
              {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
              {loading ? 'Enviando solicitação...' : 'Solicitar recuperação'}
            </button>
          </form>
        )}

        {step === 'code' && (
          <form className="grid gap-5" onSubmit={submitConfirmation}>
            <p className="m-0 text-sm leading-6 text-zinc-600">
              Se houver uma conta com este endereço, um código chegará em breve. Confira também sua caixa de spam.
            </p>
            {message && <p className="m-0 border-l-2 border-emerald-600 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900" role="status">{message}</p>}
            {error && <p className="m-0 border-l-2 border-red-600 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">{error}</p>}
            <label className="grid gap-2 text-sm font-bold text-zinc-800" htmlFor="recovery-code">
              Código de verificação
              <input
                className={`${inputClass} tracking-[0.3em]`}
                id="recovery-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </label>
            <label className="grid gap-2 text-sm font-bold text-zinc-800" htmlFor="recovery-password">
              Nova senha
              <span className="relative block">
                <input
                  className={`${inputClass} pr-12`}
                  id="recovery-password"
                  name="new_password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center text-zinc-500 transition hover:text-red-700"
                  type="button"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <PasswordVisibilityIcon visible={showPassword} />
                </button>
              </span>
            </label>
            <p className="-mt-3 mb-0 text-xs leading-5 text-zinc-500">A senha deve ter de 8 a 128 caracteres, com letras maiúsculas, minúsculas e números.</p>
            <label className="grid gap-2 text-sm font-bold text-zinc-800" htmlFor="recovery-password-confirmation">
              Confirme a nova senha
              <input
                className={inputClass}
                id="recovery-password-confirmation"
                name="new_password_confirmation"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={passwordConfirmation}
                onChange={(event) => setPasswordConfirmation(event.target.value)}
              />
            </label>
            <button
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-red-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={loading}
            >
              {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
              {loading ? 'Salvando senha...' : 'Redefinir senha'}
            </button>
            <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-100 pt-4 text-sm sm:flex-row">
              <button
                className="font-bold text-zinc-600 underline decoration-zinc-300 underline-offset-4 hover:text-red-700"
                type="button"
                onClick={returnToEmailStep}
              >
                Alterar e-mail
              </button>
              <button
                className="font-bold text-red-700 underline decoration-red-300 underline-offset-4 hover:text-red-800 disabled:cursor-not-allowed disabled:text-zinc-400"
                type="button"
                disabled={loading || resendSeconds > 0}
                onClick={resendCode}
              >
                {resendSeconds > 0
                  ? `Reenviar código em ${resendSeconds}s`
                  : 'Reenviar código'}
              </button>
            </div>
            <p className="-mt-3 mb-0 text-center text-xs leading-5 text-zinc-500">
              Se o código não chegar, solicite outro quando o contador terminar.
            </p>
          </form>
        )}

        {step === 'success' && (
          <div className="grid gap-5 text-center">
            <p className="m-0 border-l-2 border-emerald-600 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900" role="status">
              {message}
            </p>
            <Link
              className="inline-flex min-h-12 items-center justify-center rounded-sm bg-red-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-red-700"
              to="/login"
            >
              Voltar para entrar
            </Link>
          </div>
        )}

        {step !== 'success' && (
          <p className="mb-0 mt-6 border-t border-zinc-100 pt-5 text-center text-sm text-zinc-600">
            Lembrou sua senha?{' '}
            <Link className="font-bold text-red-700 underline decoration-red-300 underline-offset-4 hover:text-red-800" to="/login">
              Voltar para entrar
            </Link>
          </p>
        )}
      </section>
    </AuthLayout>
  )
}
