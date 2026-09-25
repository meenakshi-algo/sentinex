import { useEffect, useState } from 'react'
import { BrandMark } from '../brand/BrandMark'
import { api, formatCurrency, type SimulateResponse } from '../../api/client'
import { useDebounce } from '../../hooks/useDebounce'
import './WhatIfFloatingPanel.css'

export default function WhatIfFloatingPanel() {
  const [open, setOpen] = useState(false)
  const [mfa, setMfa] = useState(70)
  const [patchSla, setPatchSla] = useState(30)
  const [edr, setEdr] = useState(75)
  const [budget, setBudget] = useState(500000)
  const [result, setResult] = useState<SimulateResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const debounced = useDebounce({ mfa, patchSla, edr, budget }, 400)

  useEffect(() => {
    if (!open) return

    let cancelled = false
    setLoading(true)
    api.simulate({
      mfa_coverage: debounced.mfa,
      patch_sla_days: debounced.patchSla,
      edr_coverage: debounced.edr,
      budget: debounced.budget,
    })
      .then((response) => {
        if (!cancelled) {
          setResult(response)
          setError(null)
        }
      })
      .catch((reason) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Simulation failed')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [debounced, open])

  return (
    <div className="whatif-float">
      {open && (
        <section className="whatif-float__panel" aria-label="What-If Simulator">
          <header className="whatif-float__header">
            <div className="whatif-float__brand">
              <BrandMark size={22} />
              <div>
                <div className="whatif-float__kicker">Sentinex · Decision support</div>
                <div className="whatif-float__title">What-If Simulator</div>
              </div>
            </div>
            <button type="button" className="whatif-float__close" onClick={() => setOpen(false)} aria-label="Close What-If Simulator">×</button>
          </header>
          <p className="whatif-float__hint">Adjust live control assumptions to see the deterministic risk impact.</p>

          <div className="whatif-float__inputs">
            <label>MFA coverage <output>{mfa}%</output><input type="range" min="0" max="100" value={mfa} onChange={(event) => setMfa(Number(event.target.value))} /></label>
            <label>Patch SLA <output>{patchSla} days</output><input type="range" min="7" max="90" value={patchSla} onChange={(event) => setPatchSla(Number(event.target.value))} /></label>
            <label>EDR coverage <output>{edr}%</output><input type="range" min="0" max="100" value={edr} onChange={(event) => setEdr(Number(event.target.value))} /></label>
            <label>Security budget <output>₹</output><input className="whatif-float__budget" type="number" min="0" step="50000" value={budget} onChange={(event) => setBudget(Math.max(0, Number(event.target.value)))} /></label>
          </div>

          {error && <div className="whatif-float__error">{error}</div>}
          {result && (
            <div className="whatif-float__result">
              <div><span>Projected ALE</span><strong>{formatCurrency(result.projected_ale)}</strong></div>
              <div><span>Risk score</span><strong>{result.risk_score}</strong></div>
              <div><span>Reduction</span><strong>{formatCurrency(result.ale_reduction)}</strong></div>
            </div>
          )}
          {loading && <div className="whatif-float__status">Updating model...</div>}
        </section>
      )}
      <button type="button" className={`whatif-float__fab${open ? ' whatif-float__fab--open' : ''}`} onClick={() => setOpen(!open)} aria-label={open ? 'Close What-If Simulator' : 'Open What-If Simulator'} aria-expanded={open}>
        {open ? '×' : '↗'}
      </button>
    </div>
  )
}