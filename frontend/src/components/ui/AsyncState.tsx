import './AsyncState.css'

interface Props {
  message?: string
}

export function LoadingState({ message = 'Loading risk data…' }: Props) {
  return (
    <div className="async-state async-state--loading">
      <span className="async-state__spinner" />
      <span>{message}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="async-state async-state--error">
      <span>{message}</span>
      {onRetry && (
        <button className="btn btn--ghost" onClick={onRetry} style={{ marginTop: '0.75rem' }}>
          Retry
        </button>
      )}
    </div>
  )
}
