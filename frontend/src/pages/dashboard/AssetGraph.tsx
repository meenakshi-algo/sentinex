import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, type AssetGraph } from '../../api/client'
import { ErrorState, LoadingState } from '../../components/ui/AsyncState'
import { layoutGraph } from '../../utils/graphLayout'
import './AssetGraph.css'

export default function AssetGraphPage() {
  const [graph, setGraph] = useState<AssetGraph | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      setGraph(await api.getAssetGraph())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load asset graph')
    }
  }, [])

  useEffect(() => { load() }, [load])

  const positions = useMemo(
    () => (graph ? layoutGraph(graph.nodes, graph.edges) : {}),
    [graph],
  )

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!graph) return <LoadingState message="Loading dependency graph…" />

  return (
    <div className="card card--accent">
      <div className="card__header">
        <div>
          <div className="card__title">Asset Dependency Graph</div>
          <div className="card__subtitle">{graph.nodes.length} assets · {graph.edges.length} dependencies</div>
        </div>
        <span className="badge badge--cyan">NetworkX Centrality</span>
      </div>
      <div className="asset-graph-viz">
        <svg viewBox="0 0 100 90" className="asset-graph-viz__svg">
          {graph.edges.map((e, i) => {
            const s = positions[e.source]
            const t = positions[e.target]
            if (!s || !t) return null
            return (
              <line
                key={i}
                x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                className={`asset-graph-viz__edge${
                  hovered === e.source || hovered === e.target ? ' asset-graph-viz__edge--active' : ''
                }`}
              />
            )
          })}
          {graph.nodes.map((n) => {
            const pos = positions[n.id]
            if (!pos) return null
            return (
              <g
                key={n.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                onMouseEnter={() => setHovered(n.id)}
                onMouseLeave={() => setHovered(null)}
                className="asset-graph-viz__node-group"
              >
                <circle
                  r={n.chokepoint ? 5 : 3.5}
                  className={`asset-graph-viz__node${
                    n.chokepoint ? ' asset-graph-viz__node--choke' : ''
                  }${hovered === n.id ? ' asset-graph-viz__node--hover' : ''}`}
                />
                <text y={n.chokepoint ? 10 : 8} className="asset-graph-viz__label">
                  {n.name.length > 18 ? n.name.slice(0, 16) + '…' : n.name}
                </text>
              </g>
            )
          })}
        </svg>
        <div className="asset-graph-viz__legend">
          {graph.nodes.filter((n) => n.chokepoint).map((n) => (
            <div key={n.id} className="asset-graph-viz__legend-item">
              <span className="asset-graph-viz__legend-dot" />
              {n.name} — chokepoint (fan-in)
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
