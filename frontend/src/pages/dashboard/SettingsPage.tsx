import { useCallback, useEffect, useState } from 'react'
import { api, type RiskSummary } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { formatINR } from '../../utils/formatINR'

const SETTINGS = [
  { label: 'Risk model', value: 'FAIR + Monte Carlo' },
  { label: 'Telemetry ingestion', value: 'Live' },
  { label: 'Evidence feedback', value: 'Active' },
  { label: 'Assessment cadence', value: 'Daily' },
]

export default function SettingsPage() {
  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      const s = await api.getRiskSummary()
      setSummary(s)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load settings')
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!summary) return <LoadingState message="Loading workspace settings…" />

  return (
    <div className="page">
      <div className="grid-2">
        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Workspace configuration</div>
              <div className="panel__subtitle">Operational settings for the Sentinex command center</div>
            </div>
            <span className="badge badge--live">Operational</span>
          </div>

          <div style={{ display: 'grid', gap: '0.8rem' }}>
            {SETTINGS.map((setting) => (
              <div key={setting.label} className="stat-block">
                <span className="stat-block__label">{setting.label}</span>
                <span className="stat-block__value" style={{ fontSize: '1rem' }}>{setting.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Current risk posture</div>
              <div className="panel__subtitle">Executive snapshot from live backend data</div>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.8rem' }}>
            <div className="stat-block">
              <span className="stat-block__label">Enterprise risk score</span>
              <span className="stat-block__value">{summary.enterprise_risk_score.toFixed(0)} / 100</span>
            </div>
            <div className="stat-block">
              <span className="stat-block__label">Expected annual loss</span>
              <span className="stat-block__value">{formatINR(summary.ale)}</span>
            </div>
            <div className="stat-block">
              <span className="stat-block__label">Critical findings</span>
              <span className="stat-block__value">{summary.critical_vuln_count}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
