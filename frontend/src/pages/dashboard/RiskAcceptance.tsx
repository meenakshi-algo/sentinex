import { useCallback, useEffect, useState } from 'react'
import { api, type RiskAcceptance } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'

export default function RiskAcceptancePage() {
  const [items, setItems] = useState<RiskAcceptance[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      setError(null)
      setItems(await api.getRiskAcceptances())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load acceptances')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async () => {
    try {
      await api.createRiskAcceptance({
        description: 'New risk acceptance — pending review',
        owner: 'CISO Office',
        approval_chain: ['Security Architect', 'CISO'],
        expiry_date: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
        status: 'pending',
      })
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create acceptance')
    }
  }

  if (loading) return <LoadingState />
  if (error && items.length === 0) return <ErrorState message={error} onRetry={load} />

  return (
    <div className="card">
      <div className="card__header">
        <div>
          <div className="card__title">Risk Acceptance Register</div>
          <div className="card__subtitle">Exception workflow with approval chains</div>
        </div>
        <button className="btn btn--primary" onClick={handleCreate}>New Acceptance</button>
      </div>
      {error && <p style={{ color: 'var(--color-danger)', fontSize: '0.8125rem' }}>{error}</p>}
      <table className="data-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Owner</th>
            <th>Status</th>
            <th>Expiry</th>
            <th>Approval Chain</th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id}>
              <td style={{ maxWidth: 280 }}>{a.description}</td>
              <td>{a.owner}</td>
              <td>
                <span className={`badge ${a.status === 'approved' ? 'badge--cyan' : 'badge--amber'}`}>
                  {a.status}
                </span>
              </td>
              <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{a.expiry_date}</td>
              <td style={{ fontSize: '0.75rem' }}>{a.approval_chain.join(' → ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
