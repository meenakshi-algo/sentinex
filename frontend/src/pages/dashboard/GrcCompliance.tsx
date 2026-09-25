import { useCallback, useEffect, useState } from 'react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  api, formatRelativeTime,
  type ControlItem, type EvidenceItem, type FrameworkCoverage,
} from '../../api/client'
import { BrandLockup } from '../../components/brand/BrandMark'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'

export default function GrcCompliance() {
  const [controls, setControls] = useState<ControlItem[]>([])
  const [frameworks, setFrameworks] = useState<FrameworkCoverage[]>([])
  const [evidence, setEvidence] = useState<EvidenceItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [initialLoad, setInitialLoad] = useState(true)

  const load = useCallback(async () => {
    try {
      setError(null)
      const [c, comp, ev] = await Promise.all([
        api.getControls(),
        api.getCompliance(),
        api.getEvidenceFeed(),
      ])
      setControls(c)
      setFrameworks(comp.frameworks)
      setEvidence(ev)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load GRC data')
    } finally {
      setInitialLoad(false)
    }
  }, [])

  useEffect(() => {
    load()
    const interval = setInterval(() => {
      api.getEvidenceFeed().then(setEvidence).catch(() => {})
    }, 30_000)
    return () => clearInterval(interval)
  }, [load])

  if (error && initialLoad) return <ErrorState message={error} onRetry={load} />
  if (initialLoad) return <LoadingState message="Loading GRC & compliance…" />

  return (
    <div>
      <div className="page-brand" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
        <BrandLockup size={22} />
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card__header">
            <div>
              <div className="card__title">Control Effectiveness</div>
              <div className="card__subtitle">{controls.length} controls mapped to 4 frameworks</div>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={controls}>
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#111c32', border: '1px solid rgba(34,230,192,0.2)', borderRadius: 8 }} />
                <Bar dataKey="effectiveness_score" radius={[4, 4, 0, 0]}>
                  {controls.map((c, i) => (
                    <Cell key={i} fill={c.ccm_status === 'Partial' ? '#f5a623' : '#22e6c0'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card__header">
            <div className="card__title">Framework Coverage</div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={frameworks}>
                <XAxis dataKey="framework" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#111c32', border: '1px solid rgba(34,230,192,0.2)', borderRadius: 8 }} />
                <Bar dataKey="coverage_pct" fill="#22e6c0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card__header">
          <div>
            <div className="card__title">Evidence Feedback Feed</div>
            <div className="card__subtitle">Auto-refreshes every 30s — triggers Bayesian recalculation</div>
          </div>
          <span className="badge badge--amber badge--live">Feedback Loop</span>
        </div>
        {evidence.map((e) => (
          <div key={e.id} className="evidence-item">
            <div className="evidence-item__indicator" />
            <div>
              <div className="evidence-item__source">{e.control_name} — {e.source}</div>
              <div className="evidence-item__text">
                Effectiveness: {e.effectiveness_score}% → triggers posterior update
              </div>
              <div className="evidence-item__time">{formatRelativeTime(e.timestamp)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
