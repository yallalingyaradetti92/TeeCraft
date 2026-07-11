import React from 'react'

/**
 * Flat SVG t-shirt mockup, tinted with the selected color.
 * `side` picks the front (deep neckline, optional polo collar) or the
 * back (shallow neckline) silhouette. The print zones in the editor
 * overlay this shape.
 */
export default function ShirtMockup({ color = '#ffffff', style = 'round-neck', side = 'front', width = 420 }) {
  const stroke = '#00000022'
  const shade = '#00000014'
  const isBack = side === 'back'

  // Neckline depth: front dips low, back is a shallow curve.
  const nd = isBack ? 54 : 75
  const bodyPath =
    `M140 40 L60 90 L20 170 L85 205 L100 165 L100 440 ` +
    `Q210 460 320 440 L320 165 L335 205 L400 170 L360 90 L280 40 ` +
    `Q245 ${nd} 210 ${nd} Q175 ${nd} 140 40 Z`

  return (
    <svg viewBox="0 0 420 480" width={width} style={{ display: 'block' }}>
      {/* body + sleeves */}
      <path d={bodyPath} fill={color} stroke={stroke} strokeWidth="3" />

      {/* neck */}
      {style === 'polo' && !isBack ? (
        <g>
          <path d="M150 38 L210 95 L270 38 L250 28 L210 70 L170 28 Z" fill={shade} stroke={stroke} strokeWidth="2" />
          <circle cx="210" cy="105" r="3" fill={stroke} />
          <circle cx="210" cy="122" r="3" fill={stroke} />
        </g>
      ) : isBack ? (
        <path d="M150 38 Q210 66 270 38 Q245 52 210 52 Q175 52 150 38 Z" fill={shade} stroke={stroke} strokeWidth="2" />
      ) : (
        <path d="M148 36 Q210 96 272 36 Q245 72 210 72 Q175 72 148 36 Z" fill={shade} stroke={stroke} strokeWidth="2" />
      )}

      {/* sleeve shadows */}
      <path d="M100 165 L85 205 L100 210 Z" fill={shade} />
      <path d="M320 165 L335 205 L320 210 Z" fill={shade} />
    </svg>
  )
}
