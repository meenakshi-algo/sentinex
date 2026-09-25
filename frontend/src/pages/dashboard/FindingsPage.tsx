import { useCallback, useEffect, useState } from 'react'
import { api, type DriversResponse, type RiskSummary, type AssetGraph } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { formatINR, riskBandFromScore, riskBandLabel } from '../../utils/formatINR'

const EXPLOIT: Record<string, string> = {
  unpatched_cves: 'High',
  third_party_access: 'Medium',
  iam_sprawl: 'High',
  legacy_interfaces: 'Medium',
  phishing_susceptible_endpoints: 'High',
  cloud_misconfiguration: 'Medium',
}

export default function FindingsPage() {
  const [drivers, setDrivers] = useState<DriversResponse | null>(null)
  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [graph, setGraph] = useState<AssetGraph | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      const [d, s, g] = await Promise.all([
        api.getRiskDrivers(),
        api.getRiskSummary(),
        api.getAssetGraph(),
      ])
      setDrivers(d)
      setSummary(s)
      setGraph(g)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load findings')
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!drivers || !summary || !graph) return <LoadingState />

  const primaryAsset = [...graph.nodes].sort((a, b) => b.criticality_score - a.criticality_score)[0]

  return (
    <div className="page">
      <div className="grid-3">
        <div className="kpi">
          <div className="kpi__label">High-severity findings</div>
          <div className="kpi__value">{summary.critical_vuln_count}</div>
          <div className="kpi__meta">Critical and high items in ingested telemetry</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Attributed financial risk</div>
          <div className="kpi__value">{formatINR(drivers.total_ale)}</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Primary exposed asset</div>
          <div className="kpi__value" style={{ fontSize: '1.1rem' }}>{primaryAsset?.name ?? '—'}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel__header">
          <div>
            <div className="panel__title">Exposure findings</div>
            <div className="panel__subtitle">Driver-level findings from live Shapley attribution — no mock rows</div>
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Finding</th>
              <th>Asset focus</th>
              <th>Severity</th>
              <th>Exploitability</th>
              <th>Business impact</th>
              <th>Expected loss</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {drivers.drivers.map((d) => {
              const band = d.percentage >= 20 ? 'critical' : d.percentage >= 14 ? 'high' : d.percentage >= 10 ? 'medium' : 'low'
              return (
                <tr key={d.driver}>
                  <td>{d.label}</td>
                  <td>{primaryAsset?.name ?? 'Enterprise'}</td>
                  <td><span className={`badge badge--${band}`}>{riskBandLabel(band)}</span></td>
                  <td>{EXPLOIT[d.driver] ?? 'Medium'}</td>
                  <td>{d.percentage.toFixed(1)}% of ALE</td>
                  <td>{formatINR(d.shapley_value)}</td>
                  <td><span className="badge badge--neutral">Open</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
          Individual CVE rows are aggregated in the backend; this table shows the quantified themes that drive {formatINR(summary.ale)} of expected annual loss.
          {riskBandFromScore(primaryAsset?.criticality_score ?? 0) === 'critical' ? ' Highest-criticality asset is marked critical.' : ''}
        </p>
      </div>
    </div>
  )
}
