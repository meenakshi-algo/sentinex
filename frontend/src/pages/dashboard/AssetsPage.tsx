import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, type AssetGraph, type RiskSummary } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { formatINR, riskBandFromScore, riskBandLabel } from '../../utils/formatINR'

export default function AssetsPage() {
  const [graph, setGraph] = useState<AssetGraph | null>(null)
  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')

  const load = useCallback(async () => {
    try {
      setError(null)
      const [g, s] = await Promise.all([api.getAssetGraph(), api.getRiskSummary()])
      setGraph(g)
      setSummary(s)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load assets')
    }
  }, [])

  useEffect(() => { load() }, [load])

  const rows = useMemo(() => {
    if (!graph || !summary) return []
    const total = graph.nodes.reduce((s, n) => s + n.criticality_score, 0) || 1
    const depCount = (id: string) =>
      graph.edges.filter((e) => e.source === id || e.target === id).length
    return graph.nodes
      .map((n) => ({
        ...n,
        expectedLoss: summary.ale * (n.criticality_score / total),
        band: riskBandFromScore(n.criticality_score),
        deps: depCount(n.id),
      }))
      .sort((a, b) => b.criticality_score - a.criticality_score)
      .filter((n) => n.name.toLowerCase().includes(q.toLowerCase()) || n.business_unit.toLowerCase().includes(q.toLowerCase()))
  }, [graph, summary, q])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!graph || !summary) return <LoadingState />

  return (
    <div className="page">
      <div className="panel">
        <div className="panel__header">
          <div>
            <div className="panel__title">Asset inventory</div>
            <div className="panel__subtitle">{graph.nodes.length} business systems · expected loss allocated by criticality</div>
          </div>
          <input
            className="search-field"
            style={{ border: '1px solid var(--color-border)', padding: '0.4rem 0.7rem' }}
            placeholder="Filter assets…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Asset</th>
              <th>Business function</th>
              <th>Criticality</th>
              <th>Risk</th>
              <th>Expected loss</th>
              <th>Dependencies</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((n) => (
              <tr key={n.id}>
                <td>{n.name}</td>
                <td>{n.business_unit}</td>
                <td>{n.criticality_score.toFixed(0)}</td>
                <td><span className={`badge badge--${n.band}`}>{riskBandLabel(n.band)}</span></td>
                <td>{formatINR(n.expectedLoss)}</td>
                <td>{n.deps}</td>
                <td>
                  {n.chokepoint
                    ? <span className="badge badge--high">Chokepoint</span>
                    : <span className="badge badge--neutral">Monitored</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
