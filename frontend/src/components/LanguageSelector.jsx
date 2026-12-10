import { useState } from 'react'
import { t, getLanguageOptions } from '../i18n'

export default function LanguageSelector({ lang, onChange }) {
  const [open, setOpen] = useState(false)
  const options = getLanguageOptions()

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 bg-dark-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white hover:bg-white/10 transition-colors"
      >
        {options.find(o => o.code === lang)?.flag || '🌐'}
        {options.find(o => o.code === lang)?.name || lang}
        <span className="ml-1 text-xs">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="absolute bottom-full left-0 z-50 mt-1 bg-dark-900 border border-white/10 rounded-xl p-1 shadow-2xl min-w-[140px]">
          {options.map((opt) => (
            <button
              key={opt.code}
              onClick={() => { onChange(opt.code); setOpen(false) }}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg text-left transition-colors ${opt.code === lang ? 'bg-psy-blue/20 text-psy-light' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
            >
              {opt.flag} {opt.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
