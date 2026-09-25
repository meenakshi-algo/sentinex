import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BrandLockup, BrandMark } from '../../components/brand/BrandMark'
import {
  IconAlert,
  IconBriefcase,
  IconFileCheck,
  IconFileText,
  IconShield,
} from '../../components/icons/Icons'
import './OpeningPage.css'

const INTRO_MS = 4200
const INTRO_KEY = 'sentinex-intro-seen'

const ROLES = [
  {
    id: 'ciso',
    name: 'CISO',
    desc: 'Primary demo workspace — command center',
    to: '/dashboard',
    Icon: IconShield,
    primary: true,
  },
  {
    id: 'risk',
    name: 'Risk & Compliance Officer',
    desc: 'Controls, evidence, and coverage',
    to: '/dashboard',
    Icon: IconFileCheck,
  },
  {
    id: 'analyst',
    name: 'Security Analyst',
    desc: 'Findings and exposure detail',
    to: '/dashboard',
    Icon: IconAlert,
  },
  {
    id: 'executive',
    name: 'Executive',
    desc: 'Board-level risk and investment view',
    to: '/dashboard',
    Icon: IconBriefcase,
  },
  {
    id: 'auditor',
    name: 'Auditor',
    desc: 'Framework mapping and reports',
    to: '/dashboard',
    Icon: IconFileText,
  },
] as const

function shouldSkipIntro() {
  if (typeof window === 'undefined') return true
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
  return sessionStorage.getItem(INTRO_KEY) === '1'
}

export default function OpeningPage() {
  const navigate = useNavigate()
  const [intro, setIntro] = useState(() => !shouldSkipIntro())

  useEffect(() => {
    if (!intro) return
    const timer = window.setTimeout(() => finishIntro(), INTRO_MS)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === 'Escape' || event.key === ' ') finishIntro()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [intro])

  const finishIntro = () => {
    sessionStorage.setItem(INTRO_KEY, '1')
    setIntro(false)
  }

  const enter = (roleId: string, path: string) => {
    sessionStorage.setItem('sentinex-role', roleId)
    navigate(path)
  }

  return (
    <div className={`opening${intro ? ' opening--intro' : ''}`}>
      {intro && (
        <div
          className="sentinex-intro"
          role="dialog"
          aria-modal="true"
          aria-label="Sentinex"
          onClick={finishIntro}
        >
          <div className="sentinex-intro__stage">
            <div className="sentinex-intro__icon-wrap">
              <span className="sentinex-intro__glow" aria-hidden />
              <BrandMark size={148} alt="Sentinex" />
            </div>
            <div className="sentinex-intro__word">SENTINEX</div>
            <p className="sentinex-intro__tagline">
              Know the risk. Quantify the impact. Optimize the investment.
            </p>
          </div>
          <button type="button" className="sentinex-intro__skip">
            Skip
          </button>
        </div>
      )}

      <main className="opening-landing">
        <section className="opening-landing__copy">
          <BrandLockup size={42} />
          <h1>Turn Cyber Risk Into Business Decisions.</h1>
          <p className="opening-landing__support">
            Quantify exposure. Connect GRC. Optimize security investment.
          </p>
          <p className="opening-landing__meta">Smart India Hackathon 2026 · Enterprise cyber-risk platform</p>
        </section>

        <section className="entry-card" aria-label="Enter Sentinex">
          <div className="entry-card__kicker">Workspace</div>
          <h2>Enter Sentinex</h2>
          <p className="entry-card__hint">Choose a role to continue into the live risk workspace.</p>
          <div className="role-list">
            {ROLES.map((role) => (
              <button
                key={role.id}
                type="button"
                className={`role-card${'primary' in role && role.primary ? ' role-card--primary' : ''}`}
                onClick={() => enter(role.id, role.to)}
              >
                <span className="role-card__icon">
                  <role.Icon size={17} />
                </span>
                <span>
                  <span className="role-card__name">{role.name}</span>
                  <span className="role-card__desc">{role.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
