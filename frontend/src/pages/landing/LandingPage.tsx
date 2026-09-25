import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import GraphBackground from '../../components/background/GraphBackground'
import { api, formatCurrency } from '../../api/client'
import './LandingPage.css'

const FEATURES = [
  { icon: '⬡', title: 'Command Center', desc: 'Enterprise risk score, ALE, VaR95 at a glance' },
  { icon: '◈', title: 'Risk Drivers', desc: 'SHAP Shapley attribution across 6 risk drivers' },
  { icon: '◎', title: 'Asset Graph', desc: 'Dependency topology with chokepoint detection' },
  { icon: '◉', title: 'Financial Exposure', desc: 'Monte Carlo loss exceedance curves' },
  { icon: '⬢', title: 'What-If Simulator', desc: 'Bayesian ALE under control scenarios' },
  { icon: '◆', title: 'Investment Optimizer', desc: 'Knapsack-optimal security spend' },
  { icon: '⬟', title: 'GRC & Compliance', desc: 'Evidence feedback loop into risk model' },
  { icon: '◇', title: 'Risk Acceptance', desc: 'Exception workflow with approval chains' },
  { icon: '▣', title: 'Reports', desc: 'Regulatory-ready quantification exports' },
]

const STEPS = [
  { num: '01', title: 'Ingest Telemetry', desc: 'Normalized findings from Qualys, Tenable, Wiz, CrowdStrike' },
  { num: '02', title: 'Quantify Risk', desc: 'FAIR + Monte Carlo → ALE and VaR95 in dollars' },
  { num: '03', title: 'Attribute Drivers', desc: 'SHAP decomposition across 6 enterprise risk drivers' },
  { num: '04', title: 'Close the Loop', desc: 'Control evidence recalculates ALE via Bayesian network' },
]

const TRUST = ['ISO 27001', 'NIST CSF', 'RBI CSF', 'SEBI CSCRF']

export default function LandingPage() {
  const [stats, setStats] = useState({ ale: 0, var_95: 0, critical: 0 })

  useEffect(() => {
    api.getRiskSummary().then((s) => {
      setStats({ ale: s.ale, var_95: s.var_95, critical: s.critical_vuln_count })
    }).catch(() => {})
  }, [])

  return (
    <div className="landing">
      <GraphBackground />
      <nav className="landing__nav">
        <div className="landing__brand">
          <span className="landing__logo">⬡</span>
          <span>CyberRisk Intelligence</span>
        </div>
        <Link to="/login" className="btn btn--primary">Sign in</Link>
      </nav>

      <section className="landing__hero">
        <p className="section-label">Smart India Hackathon · PS 26105</p>
        <h1 className="landing__headline">
          Convert security telemetry<br />
          into <span className="landing__accent">financial risk</span> numbers
        </h1>
        <p className="landing__sub">
          Continuous cyber risk quantification for BFSI — Expected Annual Loss, Value at Risk,
          and a closed Bayesian feedback loop from governance evidence.
        </p>
        <div className="landing__stats">
          <div className="landing__stat">
            <span className="landing__stat-label">Expected Annual Loss</span>
            <span className="landing__stat-value">{stats.ale ? formatCurrency(stats.ale) : '—'}</span>
          </div>
          <div className="landing__stat">
            <span className="landing__stat-label">VaR 95th Percentile</span>
            <span className="landing__stat-value">{stats.var_95 ? formatCurrency(stats.var_95) : '—'}</span>
          </div>
          <div className="landing__stat">
            <span className="landing__stat-label">Assets Monitored</span>
            <span className="landing__stat-value">14</span>
          </div>
          <div className="landing__stat">
            <span className="landing__stat-label">Critical / High Findings</span>
            <span className="landing__stat-value">{stats.critical || '—'}</span>
          </div>
        </div>
      </section>

      <section className="landing__section">
        <h2 className="landing__section-title">How It Works</h2>
        <div className="landing__steps">
          {STEPS.map((s) => (
            <div key={s.num} className="landing__step">
              <span className="landing__step-num">{s.num}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing__section">
        <h2 className="landing__section-title">Platform Modules</h2>
        <div className="landing__features">
          {FEATURES.map((f) => (
            <div key={f.title} className="landing__feature">
              <span className="landing__feature-icon">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing__quote">
        <blockquote>
          "The board doesn't want a list of CVEs — they want to know what cyber risk costs us
          this year, and what happens if we invest in MFA."
        </blockquote>
        <cite>— CISO, Tier-1 BFSI Institution</cite>
      </section>

      <section className="landing__trust">
        {TRUST.map((t) => (
          <span key={t} className="pill pill--active">{t}</span>
        ))}
      </section>

      <footer className="landing__footer">
        <Link to="/login" className="btn btn--primary">Launch Dashboard →</Link>
      </footer>
    </div>
  )
}
