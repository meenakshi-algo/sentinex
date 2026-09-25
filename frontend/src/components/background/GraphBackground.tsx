import { useMemo } from 'react'
import './GraphBackground.css'

const NODES = [
  { id: 0, x: 12, y: 18 }, { id: 1, x: 28, y: 35 }, { id: 2, x: 45, y: 12 },
  { id: 3, x: 62, y: 28 }, { id: 4, x: 78, y: 15 }, { id: 5, x: 88, y: 42 },
  { id: 6, x: 18, y: 55 }, { id: 7, x: 35, y: 68 }, { id: 8, x: 52, y: 52 },
  { id: 9, x: 68, y: 62 }, { id: 10, x: 82, y: 72 }, { id: 11, x: 55, y: 82 },
  { id: 12, x: 8, y: 78 }, { id: 13, x: 92, y: 58 },
]

const EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [6, 7], [7, 8],
  [8, 9], [9, 10], [8, 11], [6, 12], [9, 13], [3, 8], [1, 8], [4, 9],
]

export default function GraphBackground() {
  const edges = useMemo(
    () =>
      EDGES.map(([a, b], i) => {
        const na = NODES[a]
        const nb = NODES[b]
        return { id: i, x1: na.x, y1: na.y, x2: nb.x, y2: nb.y }
      }),
    [],
  )

  return (
    <div className="graph-bg" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        {edges.map((e) => (
          <line
            key={e.id}
            x1={`${e.x1}%`} y1={`${e.y1}%`}
            x2={`${e.x2}%`} y2={`${e.y2}%`}
            className="graph-bg__edge"
          />
        ))}
        {NODES.map((n) => (
          <circle
            key={n.id}
            cx={`${n.x}%`} cy={`${n.y}%`}
            r="0.6"
            className="graph-bg__node"
          />
        ))}
      </svg>
    </div>
  )
}
