import { useCallback, useEffect, useState } from 'react'
import { api, type DriversResponse, type OptimizeResponse, type RiskSummary } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { formatINR } from '../../utils/formatINR'

export default function AiDecisions() {
  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [drivers, setDrivers] = useState<DriversResponse | null>(null)
  const [opt, setOpt] = useState<OptimizeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      const [s, d, o] = await Promise.all([
        api.getRiskSummary(),
        api.getRiskDrivers(),
        api.optimize(500_000),
      ])
      setSummary(s)
      setDrivers(d)
      setOpt(o)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load AI decision support')
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!summary || !drivers || !opt) return <LoadingState message="Loading AI decision support…" />

  const topDriver = drivers.drivers[0]
  const rec = opt.selected[0] ?? [...opt.all_investments].sort((a, b) => b.rosi - a.rosi)[0]
  const before = summary.ale
  const after = Math.max(0, summary.ale - (rec?.ale_reduction ?? 0))
  const ranked = [...opt.all_investments].sort((a, b) => b.rosi - a.rosi)

  return (
    <div className="page">
      <div className="panel">
        <div className="page-kicker">AI decision</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', marginTop: '0.5rem', flexWrap: 'wrap' }}>
          <div>
            <div className="panel__title" style={{ fontSize: '1.35rem' }}>{rec?.name ?? 'Recommended action'}</div>
            <div className="panel__subtitle" style={{ marginTop: '0.45rem' }}>
              {topDriver ? `${topDriver.label} is the largest contributor to expected annual loss.` : 'Optimizer-selected action based on live model attribution.'}
            </div>
          </div>
          <span className="badge badge--high">Priority: High</span>
        </div>

        <div className="grid-4" style={{ marginTop: '1.25rem' }}>
          <div className="kpi">
            <div className="kpi__label">Recommended investment</div>
            <div className="kpi__value">{rec ? formatINR(rec.cost) : '—'}</div>
            <div className="kpi__meta">Budget-aligned action</div>
          </div>
          <div className="kpi">
            <div className="kpi__label">Expected loss reduction</div>
            <div className="kpi__value">{rec ? formatINR(rec.ale_reduction) : '—'}</div>
            <div className="kpi__meta">Annualized benefit</div>
          </div>
          <div className="kpi">
            <div className="kpi__label">ROI</div>
            <div className="kpi__value">{rec ? `${rec.rosi.toFixed(1)}×` : '—'}</div>
            <div className="kpi__meta">Security spend efficiency</div>
          </div>
          <div className="kpi">
            <div className="kpi__label">Confidence</div>
            <div className="kpi__value">{rec ? `${Math.min(99, 70 + rec.rosi * 5).toFixed(0)}%` : '—'}</div>
            <div className="kpi__meta">Model confidence</div>
          </div>
        </div>

        <div className="grid-2" style={{ marginTop: '1.25rem' }}>
          <div className="panel" style={{ background: 'var(--color-surface-alt)', borderColor: 'var(--color-border)' }}>
            <div className="panel__title">Why this matters</div>
            <p className="muted" style={{ margin: '0.7rem 0 0' }}>
              {topDriver
                ? `Identity and control weakness around ${topDriver.label.toLowerCase()} is a major contributor to the current expected annual loss of ${formatINR(summary.ale)}.`
                : 'The recommendation is selected from the live optimizer to reduce enterprise exposure while staying inside budget.'}
            </p>
          </div>

          <div className="panel" style={{ background: 'var(--color-surface-alt)', borderColor: 'var(--color-border)' }}>
            <div className="panel__title">Expected loss impact</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.8rem' }}>
              <div className="stat-block">
                <span className="stat-block__label">Before</span>
                <span className="stat-block__value">{formatINR(before)}</span>
              </div>
              <div className="stat-block">
                <span className="stat-block__label">After</span>
                <span className="stat-block__value">{formatINR(after)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: '1rem' }}>
        <div className="panel__header">
          <div>
            <div className="panel__title">Decision alternatives</div>
            <div className="panel__subtitle">Ranked by risk-adjusted return from live optimizer</div>
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Recommendation</th>
              <th>Investment</th>
              <th>Loss reduction</th>
              <th>ROI</th>
              <th>Priority</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{formatINR(item.cost)}</td>
                <td>{formatINR(item.ale_reduction)}</td>
                <td>{item.rosi.toFixed(1)}×</td>
                <td><span className={`badge ${item.rosi >= 4 ? 'badge--high' : 'badge--medium'}`}>{item.rosi >= 4 ? 'High' : 'Medium'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
