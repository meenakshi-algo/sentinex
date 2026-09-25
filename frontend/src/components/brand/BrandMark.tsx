import './BrandMark.css'

export const SENTINEX_SHIELD_SRC = '/brand/sentinex-shield.png'

interface BrandMarkProps {
  size?: number
  className?: string
  alt?: string
}

export function BrandMark({ size = 32, className = '', alt = '' }: BrandMarkProps) {
  return (
    <img
      src={SENTINEX_SHIELD_SRC}
      alt={alt}
      width={size}
      height={size}
      className={`brand-mark ${className}`.trim()}
      style={{ ['--brand-size' as string]: `${size}px` }}
      decoding="async"
      draggable={false}
    />
  )
}

interface BrandLockupProps {
  size?: number
  className?: string
  onDark?: boolean
}

export function BrandLockup({ size = 28, className = '', onDark = false }: BrandLockupProps) {
  return (
    <span className={`brand-lockup${onDark ? ' brand-lockup--on-dark' : ''} ${className}`.trim()}>
      <BrandMark size={size} />
      <span className="brand-lockup__word">Sentinex</span>
    </span>
  )
}
