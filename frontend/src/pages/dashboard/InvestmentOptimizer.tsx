import { useCallback, useEffect, useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, formatCurrency, type OptimizeResponse } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'

export default function InvestmentOptimizer() {
  const [budget, setBudget] = useState(500_000)
  const [data, setData] = useState<OptimizeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (b: number) => {
    try {
      setLoading(true)
      setError(null)
      setData(await api.optimize(b))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Optimization failed')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load(budget) }, [budget, load])

  if (error && !data) return <ErrorState message={error} onRetry={() => load(budget)} />

  const frontier = data?.efficient_frontier.map((p) => ({
    cost: p.cumulative_cost,
    reduction: p.cumulative_reduction,
  })) ?? []

  return (
    <div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="slider-group" style={{ marginBottom: 0 }}>
          <div className="slider-group__header">
            <span className="slider-group__label">Budget</span>
            <span className="slider-group__value">{formatCurrency(budget)}</span>
          </div>
          <input
            type="range"
            min={100000}
            max={1500000}
            step={50000}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
          />
        </div>
      </div>

      {loading && !data && <LoadingState message="Running knapsack optimizer…" />}

      {data && (
        <div className="grid-2">
          <div className="card card--accent">
            <div className="card__header">
              <div>
                <div className="card__title">Efficient Frontier</div>
                <div className="card__subtitle">
                  Selected reduction: {formatCurrency(data.total_ale_reduction)} · Cost: {formatCurrency(data.total_cost)}
                </div>
              </div>
            </div>
            <div className="chart-container chart-container--tall">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={frontier}>
                  <XAxis dataKey="cost" tickFormatter={(v) => formatCurrency(v)} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => formatCurrency(v)} tickLine={false} axisLine={false} width={55} />
                  <Tooltip
                    contentStyle={{ background: '#111c32', border: '1px solid rgba(34,230,192,0.2)', borderRadius: 8 }}
                    formatter={(v) => [formatCurrency(Number(v)), 'Cumulative Reduction']}
                  />
                  <Bar dataKey="reduction" fill="#22e6c0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card__title">Portfolio (Budget: {formatCurrency(budget)})</div>
            <table className="data-table" style={{ marginTop: '1rem' }}>
              <thead>
                <tr>
                  <th>Investment</th>
                  <th>Cost</th>
                  <th>ALE Reduction</th>
                  <th>ROSI</th>
                  <th>Selected</th>
                </tr>
              </thead>
              <tbody>
                {data.all_investments.map((inv) => (
                  <tr key={inv.id}>
                    <td>{inv.name}</td>
                    <td>{formatCurrency(inv.cost)}</td>
                    <td style={{ color: 'var(--color-accent-primary)' }}>{formatCurrency(inv.ale_reduction)}</td>
                    <td>{inv.rosi.toFixed(2)}×</td>
                    <td>
                      {inv.selected
                        ? <span className="badge badge--cyan">Yes</span>
                        : <span className="badge badge--muted">No</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
