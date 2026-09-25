import { useCallback, useEffect, useState } from 'react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { api, type DriversResponse, type OptimizeResponse, type RiskSummary, type AssetGraph } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { CHART_TOOLTIP } from '../../data/navigation'
import { formatINR, formatINRAxis, riskBandFromScore, riskBandLabel } from '../../utils/formatINR'

export default function CommandCenter() {
  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [graph, setGraph] = useState<AssetGraph | null>(null)
  const [drivers, setDrivers] = useState<DriversResponse | null>(null)
  const [opt, setOpt] = useState<OptimizeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      const [s, g, d, o] = await Promise.all([
        api.getRiskSummary(),
        api.getAssetGraph(),
        api.getRiskDrivers(),
        api.optimize(500_000),
      ])
      setSummary(s)
      setGraph(g)
      setDrivers(d)
      setOpt(o)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load command center')
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!summary || !graph || !drivers || !opt) return <LoadingState />

  const trend = summary.trend_12m.map((t) => ({
    month: String(t.month).slice(0, 3),
    ale: t.ale,
  }))

  const totalCrit = graph.nodes.reduce((s, n) => s + n.criticality_score, 0) || 1
  const topAssets = [...graph.nodes]
    .sort((a, b) => b.criticality_score - a.criticality_score)
    .slice(0, 5)
    .map((n) => ({
      ...n,
      expectedLoss: summary.ale * (n.criticality_score / totalCrit),
      band: riskBandFromScore(n.criticality_score),
    }))

  const topDriver = drivers.drivers[0]
  const rec = opt.selected[0] ?? opt.all_investments.sort((a, b) => b.rosi - a.rosi)[0]

  return (
    <div className="page">
      <div className="flow-row">
        <span className="flow-row__step">Technical findings</span>
        <span className="flow-row__arrow">→</span>
        <span className="flow-row__step">Cyber exposure</span>
        <span className="flow-row__arrow">→</span>
        <span className="flow-row__step">Financial risk</span>
        <span className="flow-row__arrow">→</span>
        <span className="flow-row__step">Investment decision</span>
      </div>

      <div className="grid-4">
        <div className="kpi">
          <div className="kpi__label">Cyber Risk Score</div>
          <div className="kpi__value">{summary.enterprise_risk_score.toFixed(0)} <span className="muted">/ 100</span></div>
          <div className="kpi__meta">FAIR composite of exposure and findings</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Expected Annual Loss</div>
          <div className="kpi__value">{formatINR(summary.ale)}</div>
          <div className="kpi__meta">Bottom-up asset aggregation</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Critical / High Findings</div>
          <div className="kpi__value" style={{ color: 'var(--color-critical)' }}>{summary.critical_vuln_count}</div>
          <div className="kpi__meta">Open high-severity items in telemetry</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Value at Risk (95%)</div>
          <div className="kpi__value">{formatINR(summary.var_95)}</div>
          <div className="kpi__meta">Monte Carlo tail exposure</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Risk trend</div>
              <div className="panel__subtitle">Expected annual loss over 12 months</div>
            </div>
          </div>
          <div className="chart-container chart-container--tall">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => formatINRAxis(Number(v))} tickLine={false} axisLine={false} width={58} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [formatINR(Number(v)), 'Expected loss']} />
                <Area type="monotone" dataKey="ale" stroke="#173f35" fill="#173f35" fillOpacity={0.12} strokeWidth={1.75} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Highest-risk business assets</div>
              <div className="panel__subtitle">Allocated from enterprise ALE by criticality</div>
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Risk</th>
                <th>Expected loss</th>
              </tr>
            </thead>
            <tbody>
              {topAssets.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div>{a.name}</div>
                    <div className="muted">{a.business_unit}</div>
                  </td>
                  <td><span className={`badge badge--${a.band}`}>{riskBandLabel(a.band)}</span></td>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>{formatINR(a.expectedLoss)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Risk drivers</div>
              <div className="panel__subtitle">Technical issue → business exposure → financial risk</div>
            </div>
          </div>
          {drivers.drivers.slice(0, 6).map((d) => (
            <div key={d.driver} style={{ marginBottom: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: 6 }}>
                <span>{d.label}</span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formatINR(d.shapley_value)} · {d.percentage}%</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${Math.min(100, d.percentage)}%` }} />
              </div>
            </div>
          ))}
        </div>

        {rec && (
          <div className="panel">
            <div className="page-kicker">AI decision</div>
            <div className="panel__title" style={{ marginTop: '0.35rem', fontSize: '1.05rem' }}>{rec.name}</div>
            <p className="muted" style={{ margin: '0.5rem 0 1rem' }}>
              {topDriver
                ? `${topDriver.label} is the largest Shapley contributor. This investment is selected to reduce expected annual loss within the current budget.`
                : 'Selected by the knapsack optimizer to maximize expected loss reduction.'}
            </p>
            <div className="grid-2">
              <div>
                <div className="kpi__label">Recommended investment</div>
                <div className="kpi__value" style={{ fontSize: '1.25rem' }}>{formatINR(rec.cost)}</div>
              </div>
              <div>
                <div className="kpi__label">Expected loss reduction</div>
                <div className="kpi__value" style={{ fontSize: '1.25rem' }}>{formatINR(rec.ale_reduction)}</div>
              </div>
              <div>
                <div className="kpi__label">ROI</div>
                <div className="kpi__value" style={{ fontSize: '1.25rem' }}>{rec.rosi.toFixed(1)}×</div>
              </div>
              <div>
                <div className="kpi__label">Priority</div>
                <div style={{ marginTop: '0.5rem' }}><span className="badge badge--high">High</span></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
