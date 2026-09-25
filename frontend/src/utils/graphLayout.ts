import type { GraphEdge, GraphNode } from '../api/client'

/** Simple force-free layout: chokepoints center, others in rings by criticality */
export function layoutGraph(
  nodes: GraphNode[],
  _edges: GraphEdge[],
): Record<string, { x: number; y: number }> {
  const positions: Record<string, { x: number; y: number }> = {}
  const choke = nodes.filter((n) => n.chokepoint)
  const rest = nodes.filter((n) => !n.chokepoint)

  choke.forEach((n, i) => {
    const angle = (i / Math.max(choke.length, 1)) * Math.PI * 2
    positions[n.id] = {
      x: 50 + Math.cos(angle) * 12,
      y: 40 + Math.sin(angle) * 10,
    }
  })

  rest.forEach((n, i) => {
    const angle = (i / Math.max(rest.length, 1)) * Math.PI * 2 - Math.PI / 2
    const radius = 28 + (100 - n.criticality_score) * 0.15
    positions[n.id] = {
      x: 50 + Math.cos(angle) * radius,
      y: 45 + Math.sin(angle) * radius * 0.7,
    }
  })

  return positions
}
