import { useCallback, useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, type DriversResponse } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { CHART_TOOLTIP } from '../../data/navigation'
import { formatINR, formatINRAxis } from '../../utils/formatINR'

const LAYER: Record<string, { technical: string; business: string }> = {
  unpatched_cves: { technical: 'Unpatched vulnerabilities', business: 'Service disruption on critical systems' },
  third_party_access: { technical: 'Third-party access paths', business: 'Vendor-originated breach exposure' },
  iam_sprawl: { technical: 'Identity sprawl', business: 'Privilege abuse and account takeover' },
  legacy_interfaces: { technical: 'Legacy interfaces', business: 'Unaudited payment / core channels' },
  phishing_susceptible_endpoints: { technical: 'Phishing-susceptible endpoints', business: 'Workforce-driven initial access' },
  cloud_misconfiguration: { technical: 'Cloud misconfiguration', business: 'Data-store exposure' },
}

export default function RiskDrivers() {
  const [data, setData] = useState<DriversResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      setData(await api.getRiskDrivers())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load drivers')
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!data) return <LoadingState />

  const chartData = data.drivers.map((d) => ({
    name: d.label,
    value: d.shapley_value,
  }))

  return (
    <div className="page">
      <div className="flow-row">
        <span className="flow-row__step">Technical issue</span>
        <span className="flow-row__arrow">→</span>
        <span className="flow-row__step">Business exposure</span>
        <span className="flow-row__arrow">→</span>
        <span className="flow-row__step">Financial risk ({formatINR(data.total_ale)})</span>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Contribution to expected annual loss</div>
              <div className="panel__subtitle">Shapley attribution across six drivers</div>
            </div>
          </div>
          <div className="chart-container chart-container--tall">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => formatINRAxis(v)} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={150} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={CHART_TOOLTIP} formatter={(v) => [formatINR(Number(v)), 'Attributed loss']} />
                <Bar dataKey="value" radius={[0, 3, 3, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={i === 0 ? '#173f35' : '#43877a'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel__title">Ranked drivers</div>
          <table className="data-table" style={{ marginTop: '0.75rem' }}>
            <thead>
              <tr>
                <th>Technical issue</th>
                <th>Business exposure</th>
                <th>Financial risk</th>
              </tr>
            </thead>
            <tbody>
              {data.drivers.map((d) => {
                const layer = LAYER[d.driver]
                return (
                  <tr key={d.driver}>
                    <td>{layer?.technical ?? d.label}</td>
                    <td className="muted">{layer?.business ?? 'Operational impact'}</td>
                    <td>
                      {formatINR(d.shapley_value)}
                      <div className="muted">{d.percentage}%</div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
