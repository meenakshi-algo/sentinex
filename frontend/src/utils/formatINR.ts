/** Backend stores USD-denominated figures; display as INR for BFSI executives. */
export const USD_TO_INR = 83.5

export function toINR(usd: number): number {
  return usd * USD_TO_INR
}

export function formatINR(usd: number): string {
  const n = toINR(usd)
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  const v = abs

  if (v >= 1_00_00_000) {
    const cr = v / 1_00_00_000
    const digits = cr >= 10 ? 1 : 2
    return `${sign}₹${cr.toFixed(digits)} Cr`
  }
  if (v >= 1_00_000) {
    const lakh = v / 1_00_000
    const digits = lakh >= 10 ? 0 : 1
    return `${sign}₹${lakh.toFixed(digits)} Lakh`
  }
  return `${sign}₹${Math.round(v).toLocaleString('en-IN')}`
}

export function formatINRAxis(usd: number): string {
  const n = toINR(usd)
  const abs = Math.abs(n)
  if (abs >= 1_00_00_000) return `₹${(abs / 1_00_00_000).toFixed(1)}Cr`
  if (abs >= 1_00_000) return `₹${(abs / 1_00_000).toFixed(0)}L`
  return `₹${Math.round(abs / 1000)}k`
}

export type RiskBand = 'critical' | 'high' | 'medium' | 'low'

export function riskBandFromScore(score: number): RiskBand {
  if (score >= 90) return 'critical'
  if (score >= 80) return 'high'
  if (score >= 70) return 'medium'
  return 'low'
}

export function riskBandLabel(band: RiskBand): string {
  return band.charAt(0).toUpperCase() + band.slice(1)
}
