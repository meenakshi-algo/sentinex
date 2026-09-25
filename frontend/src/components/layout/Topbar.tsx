import { BrandLockup } from '../brand/BrandMark'
import { IconSearch } from '../icons/Icons'
import './Topbar.css'

interface TopbarProps {
  title: string
  subtitle?: string
}

const ROLE_LABELS: Record<string, string> = {
  ciso: 'CISO workspace',
  risk: 'Risk & Compliance workspace',
  analyst: 'Analyst workspace',
  executive: 'Executive workspace',
  auditor: 'Auditor workspace',
}

export default function Topbar({ title, subtitle }: TopbarProps) {
  const role = typeof window !== 'undefined' ? sessionStorage.getItem('sentinex-role') : null
  const workspace = ROLE_LABELS[role ?? ''] ?? 'CISO workspace'

  return (
    <header className="topbar">
      <div>
        <div className="topbar__brand-line">
          <BrandLockup size={18} />
        </div>
        <h1 className="topbar__title">{title}</h1>
        {subtitle && <p className="topbar__subtitle">{subtitle}</p>}
      </div>
      <div className="topbar__actions">
        <label className="search-field">
          <IconSearch size={14} />
          <input type="search" placeholder="Search assets, findings…" />
        </label>
        <span className="topbar__meta">
          Last updated · just now
        </span>
        <span className="badge badge--live">Operational</span>
        <div className="topbar__user">
          <span className="topbar__avatar">RK</span>
          <span>
            <strong>Risk Office</strong>
            <small>{workspace}</small>
          </span>
        </div>
      </div>
    </header>
  )
}
