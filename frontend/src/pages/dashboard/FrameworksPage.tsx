import { useCallback, useEffect, useState } from 'react'
import { api, type ControlItem, type FrameworkCoverage } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'

export default function FrameworksPage() {
  const [frameworks, setFrameworks] = useState<FrameworkCoverage[]>([])
  const [controls, setControls] = useState<ControlItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      setError(null)
      const [comp, c] = await Promise.all([api.getCompliance(), api.getControls()])
      setFrameworks(comp.frameworks)
      setControls(c)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load framework mapping')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (error && loading) return <ErrorState message={error} onRetry={load} />
  if (loading) return <LoadingState message="Loading framework coverage…" />

  return (
    <div className="page">
      <div className="grid-2">
        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Framework coverage</div>
              <div className="panel__subtitle">Control mapping across key regulatory and governance requirements</div>
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Framework</th>
                <th>Coverage</th>
                <th>Mapped controls</th>
                <th>Total controls</th>
              </tr>
            </thead>
            <tbody>
              {frameworks.map((f) => (
                <tr key={f.framework}>
                  <td>{f.framework}</td>
                  <td>{f.coverage_pct}%</td>
                  <td>{f.mapped_controls}</td>
                  <td>{f.total_controls}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <div className="panel__header">
            <div>
              <div className="panel__title">Control mapping</div>
              <div className="panel__subtitle">Connects technical controls to business coverage and evidence</div>
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Control</th>
                <th>Frameworks</th>
                <th>Effectiveness</th>
              </tr>
            </thead>
            <tbody>
              {controls.map((control) => (
                <tr key={control.id}>
                  <td>{control.name}</td>
                  <td>{Object.keys(control.framework_mapping).join(', ') || '—'}</td>
                  <td>{control.effectiveness_score}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
