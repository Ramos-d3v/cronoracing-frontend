import { Link, NavLink, Outlet } from 'react-router-dom'
import { Logo } from '../../components/brand/Logo'
import './athlete.css'

export function AthleteShell({ user, token, onLogout }) {
  const firstName = user.name?.split(' ')[0] || 'Atleta'
  return (
    <div className="athlete-shell">
      <header className="athlete-header">
        <Link className="athlete-brand" to="/atleta/provas" aria-label="CronoRacing — área do atleta">
          <Logo />
          <span className="athlete-brand-label">ÁREA DO ATLETA</span>
        </Link>
        <nav className="athlete-nav" aria-label="Navegação do atleta">
          <NavLink to="/atleta/provas">Explorar provas</NavLink>
          <NavLink to="/atleta/minhas-corridas">Minhas corridas</NavLink>
        </nav>
        <div className="athlete-account">
          <span className="athlete-avatar" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</span>
          <span className="athlete-account-name">{firstName}</span>
          <button type="button" onClick={onLogout} aria-label="Sair da conta">Sair ↗</button>
        </div>
      </header>
      <Outlet context={{ user, token }} />
      <footer className="athlete-footer">
        <span>CRONORACING · FEITO PARA QUEM NÃO PARA</span>
        <span>ÁREA DO ATLETA</span>
      </footer>
    </div>
  )
}
