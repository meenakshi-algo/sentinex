import { useEffect, useState } from 'react'
import { BrandLockup } from '../../components/brand/BrandMark'
import { api, formatCurrency, type SimulateResponse } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { useDebounce } from '../../hooks/useDebounce'

export default function WhatIfSimulator() {
  const [mfa, setMfa] = useState(70)
  const [patchSla, setPatchSla] = useState(30)
  const [edr, setEdr] = useState(75)
  const [budget] = useState(500_000)
  const [result, setResult] = useState<SimulateResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const debounced = useDebounce({ mfa, patchSla, edr, budget }, 400)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api.simulate({
      mfa_coverage: debounced.mfa,
      patch_sla_days: debounced.patchSla,
      edr_coverage: debounced.edr,
      budget: debounced.budget,
    })
      .then((res) => { if (!cancelled) { setResult(res); setError(null) } })
      .catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Simulation failed') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [debounced])

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
        <BrandLockup size={22} />
      </div>
      <div className="grid-2">
      <div className="card">
        <div className="card__title">Control Coverage Sliders</div>
        <div style={{ marginTop: '1.5rem' }}>
          <div className="slider-group">
            <div className="slider-group__header">
              <span className="slider-group__label">MFA Coverage</span>
              <span className="slider-group__value">{mfa}%</span>
            </div>
            <input type="range" min={0} max={100} value={mfa} onChange={(e) => setMfa(Number(e.target.value))} />
          </div>
          <div className="slider-group">
            <div className="slider-group__header">
              <span className="slider-group__label">Patch SLA (days)</span>
              <span className="slider-group__value">{patchSla}d</span>
            </div>
            <input type="range" min={7} max={90} value={patchSla} onChange={(e) => setPatchSla(Number(e.target.value))} />
          </div>
          <div className="slider-group">
            <div className="slider-group__header">
              <span className="slider-group__label">EDR Coverage</span>
              <span className="slider-group__value">{edr}%</span>
            </div>
            <input type="range" min={0} max={100} value={edr} onChange={(e) => setEdr(Number(e.target.value))} />
          </div>
        </div>
        {result && (
          <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: 'var(--color-text-dim)' }}>
            Evidence: MFA={result.control_evidence.MFA}, EDR={result.control_evidence.EDR}, Patch={result.control_evidence['Patch Management']}
          </div>
        )}
      </div>

      <div className="card card--accent">
        <div className="card__title">Projected Outcome</div>
        {error && <ErrorState message={error} />}
        {loading && !result && <LoadingState message="Running simulation…" />}
        {result && (
          <>
            <div className="grid-2" style={{ marginTop: '1.5rem' }}>
              <div className="stat-block">
                <span className="stat-block__label">Projected ALE</span>
                <span className="stat-block__value">{formatCurrency(result.projected_ale)}</span>
              </div>
              <div className="stat-block">
                <span className="stat-block__label">Risk Score</span>
                <span className="stat-block__value">{result.risk_score}</span>
              </div>
              <div className="stat-block">
                <span className="stat-block__label">Baseline ALE</span>
                <span className="stat-block__value" style={{ fontSize: '1.25rem' }}>{formatCurrency(result.baseline_ale)}</span>
              </div>
              <div className="stat-block">
                <span className="stat-block__label">ALE Reduction</span>
                <span className="stat-block__value" style={{ fontSize: '1.25rem' }}>{formatCurrency(result.ale_reduction)}</span>
              </div>
            </div>
            <div style={{ marginTop: '1.5rem' }}>
              <span className="badge badge--amber">Bayesian + FAIR blend</span>
              {loading && <span className="badge badge--muted" style={{ marginLeft: '0.5rem' }}>Updating…</span>}
            </div>
          </>
        )}
      </div>
    </div>
    </div>
  )
}
