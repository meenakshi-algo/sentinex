const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, options?: RequestInit, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      ...options,
      signal: controller.signal,
    })
    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText)
      throw new ApiError(res.status, text || `HTTP ${res.status}`)
    }
    return res.json() as Promise<T>
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('Simulation timed out. Check the backend database connection.')
    }
    throw error
  } finally {
    window.clearTimeout(timeout)
  }
}

export interface RiskSummary {
  enterprise_risk_score: number
  ale: number
  var_95: number
  critical_vuln_count: number
  trend_12m: { month: string; ale: number }[]
  loss_exceedance_curve: { loss_threshold: number; probability_of_exceeding: number }[]
}

export interface DriverItem {
  driver: string
  shapley_value: number
  percentage: number
  label: string
}

export interface DriversResponse {
  total_ale: number
  drivers: DriverItem[]
}

export interface GraphNode {
  id: string
  name: string
  criticality_score: number
  business_unit: string
  chokepoint: boolean
}

export interface GraphEdge {
  source: string
  target: string
}

export interface AssetGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface SimulateParams {
  mfa_coverage: number
  patch_sla_days: number
  edr_coverage: number
  budget: number
}

export interface SimulateResponse {
  projected_ale: number
  risk_score: number
  baseline_ale: number
  ale_reduction: number
  control_evidence: Record<string, string>
}

export interface InvestmentItem {
  id: string
  name: string
  cost: number
  ale_reduction: number
  rosi: number
  selected?: boolean
}

export interface OptimizeResponse {
  budget: number
  total_cost: number
  total_ale_reduction: number
  selected: InvestmentItem[]
  all_investments: InvestmentItem[]
  efficient_frontier: { cumulative_cost: number; cumulative_reduction: number; rosi: number }[]
}

export interface ControlItem {
  id: string
  name: string
  effectiveness_score: number
  framework_mapping: Record<string, string[]>
  ccm_status: string
}

export interface EvidenceItem {
  id: string
  control_id: string
  control_name: string
  timestamp: string
  effectiveness_score: number
  source: string
}

export interface FrameworkCoverage {
  framework: string
  coverage_pct: number
  mapped_controls: number
  total_controls: number
}

export interface RiskAcceptance {
  id: string
  description: string
  owner: string
  approval_chain: string[]
  expiry_date: string
  status: string
  created_at: string
}

export interface CopilotResponse {
  answer: string
  grounded: boolean
}

export const api = {
  getRiskSummary: () => request<RiskSummary>('/api/risk/summary'),
  getRiskDrivers: () => request<DriversResponse>('/api/risk/drivers'),
  getAssetGraph: () => request<AssetGraph>('/api/assets/graph'),
  simulate: (body: SimulateParams) =>
    request<SimulateResponse>('/api/simulate', { method: 'POST', body: JSON.stringify(body) }),
  optimize: (budget: number) =>
    request<OptimizeResponse>('/api/optimize', { method: 'POST', body: JSON.stringify({ budget }) }),
  getControls: () => request<ControlItem[]>('/api/grc/controls'),
  getEvidenceFeed: () => request<EvidenceItem[]>('/api/grc/evidence-feed'),
  getCompliance: () => request<{ frameworks: FrameworkCoverage[] }>('/api/compliance/frameworks'),
  getRiskAcceptances: () => request<RiskAcceptance[]>('/api/risk-acceptances'),
  createRiskAcceptance: (body: Omit<RiskAcceptance, 'id' | 'created_at'>) =>
    request<RiskAcceptance>('/api/risk-acceptances', { method: 'POST', body: JSON.stringify(body) }),
  askCopilot: (question: string) =>
    request<CopilotResponse>('/api/copilot/ask', { method: 'POST', body: JSON.stringify({ question }) }),
}

export { formatINR as formatCurrency } from '../utils/formatINR'

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}
