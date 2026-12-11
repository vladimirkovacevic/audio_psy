import { useState } from 'react'
import { t } from '../i18n'

export default function LabelBadge({ label, onRemove, onClick, small = false }) {
  const [hovered, setHovered] = useState(false)

  const handleClick = (e) => {
    e.stopPropagation()
    if (onClick) onClick(label)
  }

  const handleRemove = (e) => {
    e.stopPropagation()
    if (onRemove) onRemove(label)
  }

  const className = `inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium border transition-all ${
    hovered
      ? 'opacity-90 scale-105'
      : 'opacity-100 scale-100'
  }`

  const style = {
    backgroundColor: label.color + '15',
    borderColor: label.color + '40',
    color: label.color,
  }

  return (
    <span
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={className}
      style={style}
    >
      {label.name}
      {onRemove && hovered && (
        <button
          onClick={handleRemove}
          className="ml-1 text-xs font-bold text-red-400 hover:text-red-300"
          title="Remove"
        >
          ×
        </button>
      )}
    </span>
  )
}
