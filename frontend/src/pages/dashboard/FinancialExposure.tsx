import { useCallback, useEffect, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type RiskSummary } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { CHART_TOOLTIP } from '../../data/navigation'
import { formatINR, formatINRAxis } from '../../utils/formatINR'

export default function FinancialExposure() {
  const [data, setData] = useState<RiskSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      setData(await api.getRiskSummary())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load exposure data')
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!data) return <LoadingState />

  const exceedance = data.loss_exceedance_curve.map((p) => ({
    threshold: p.loss_threshold,
    prob: p.probability_of_exceeding,
  }))

  const trend = data.trend_12m.map((t) => ({
    month: String(t.month).slice(0, 3),
    ale: t.ale,
  }))

  return (
    <div className="page">
      <div className="grid-4">
        <div className="kpi">
          <div className="kpi__label">Expected Annual Loss</div>
          <div className="kpi__value">{formatINR(data.ale)}</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Value at Risk (95%)</div>
          <div className="kpi__value">{formatINR(data.var_95)}</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">VaR / ALE</div>
          <div className="kpi__value">{(data.var_95 / data.ale).toFixed(2)}×</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Tail premium</div>
          <div className="kpi__value">{formatINR(data.var_95 - data.ale)}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Expected loss trend</div>
              <div className="panel__subtitle">12-month ALE path from the risk engine</div>
            </div>
          </div>
          <div className="chart-container chart-container--tall">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => formatINRAxis(Number(v))} tickLine={false} axisLine={false} width={58} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [formatINR(Number(v)), 'ALE']} />
                <Line type="monotone" dataKey="ale" stroke="#173f35" strokeWidth={1.75} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Loss exceedance</div>
              <div className="panel__subtitle">Probability of exceeding a loss threshold</div>
            </div>
          </div>
          <div className="chart-container chart-container--tall">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={exceedance}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="threshold" tickFormatter={(v) => formatINRAxis(v)} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`} tickLine={false} axisLine={false} domain={[0, 1]} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP}
                  formatter={(v, _n, p) => [
                    `${(Number(v) * 100).toFixed(1)}%`,
                    `P(exceed ${formatINR(p.payload.threshold)})`,
                  ]}
                />
                <Line type="monotone" dataKey="prob" stroke="#c58a24" strokeWidth={1.75} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
