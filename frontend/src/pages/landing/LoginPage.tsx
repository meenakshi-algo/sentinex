import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandLockup } from '../../components/brand/BrandMark'
import './LoginPage.css'

export default function LoginPage() {
  const navigate = useNavigate()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    sessionStorage.setItem('sentinex-role', 'ciso')
    navigate('/dashboard')
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-card__brand">
          <BrandLockup size={28} />
        </div>
        <div className="page-kicker">Cyber Risk Intelligence</div>
        <h1>Sign in to your workspace</h1>
        <p className="login-card__sub">Access risk quantification, GRC evidence, and decision support.</p>
        <form onSubmit={submit}>
          <label>Email<input type="email" placeholder="you@company.com" required /></label>
          <label>Password<input type="password" placeholder="Enter your password" required /></label>
          <button className="btn btn--primary login-card__submit" type="submit">Continue to workspace</button>
        </form>
        <p className="login-card__note">Authentication is not connected in this local workspace.</p>
        <Link className="login-card__back" to="/">Back to overview</Link>
      </section>
    </main>
  )
}
