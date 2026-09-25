import { useCallback, useEffect, useState } from 'react'
import { api, formatCurrency, type FrameworkCoverage, type RiskSummary } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'

const REPORTS = [
  { name: 'Enterprise Risk Quantification Report', type: 'PDF', updated: 'Today' },
  { name: 'FAIR Methodology Appendix', type: 'PDF', updated: 'Today' },
  { name: 'Board Risk Summary (1-page)', type: 'PDF', updated: 'Weekly' },
  { name: 'RBI CSF Alignment Matrix', type: 'XLSX', updated: 'Monthly' },
  { name: 'Monte Carlo Loss Distribution', type: 'CSV', updated: 'Today' },
]

export default function Reports() {
  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [frameworks, setFrameworks] = useState<FrameworkCoverage[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      const [s, c] = await Promise.all([api.getRiskSummary(), api.getCompliance()])
      setSummary(s)
      setFrameworks(c.frameworks)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load report data')
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!summary) return <LoadingState />

  return (
    <div className="grid-2">
      <div className="card">
        <div className="card__title">Available Reports</div>
        <table className="data-table" style={{ marginTop: '1rem' }}>
          <thead>
            <tr>
              <th>Report</th>
              <th>Format</th>
              <th>Updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {REPORTS.map((r) => (
              <tr key={r.name}>
                <td>{r.name}</td>
                <td><span className="badge badge--muted">{r.type}</span></td>
                <td style={{ fontSize: '0.75rem' }}>{r.updated}</td>
                <td><button className="btn btn--ghost" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>Export</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card card--accent">
        <div className="card__title">Report Preview — Live Metrics</div>
        <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="stat-block">
            <span className="stat-block__label">Enterprise ALE</span>
            <span className="stat-block__value">{formatCurrency(summary.ale)}</span>
          </div>
          <div className="stat-block">
            <span className="stat-block__label">VaR 95%</span>
            <span className="stat-block__value">{formatCurrency(summary.var_95)}</span>
          </div>
          <div>
            <span className="section-label">Regulatory Trust</span>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
              {frameworks.map((f) => (
                <span key={f.framework} className="pill pill--active">{f.framework} {f.coverage_pct}%</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
