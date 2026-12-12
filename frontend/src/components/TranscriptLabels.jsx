import { useState } from 'react'
import { t } from '../i18n'

const DEFAULT_COLOR = '#287BCB'

const chipStyle = (color) => ({
  backgroundColor: color + '15',
  borderColor: color + '40',
  color,
})

// Labels on a single transcript: remove attached ones, attach existing ones,
// or create a new label (name + color) and attach it in one step.
export default function TranscriptLabels({ labels = [], allLabels = [], onAdd, onRemove, onCreate, lang }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState(DEFAULT_COLOR)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const available = allLabels.filter((l) => !labels.some((tl) => tl.id === l.id))

  const run = async (fn) => {
    setBusy(true)
    setError('')
    const result = await fn()
    setBusy(false)
    if (result !== true) {
      setError(`${t('labelActionFailed', lang)}${typeof result === 'string' && result ? `: ${result}` : ''}`)
    }
    return result === true
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const ok = await run(() => onCreate(trimmed, color))
    if (ok) {
      setName('')
      setColor(DEFAULT_COLOR)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {labels.length === 0 && (
          <span className="text-xs text-slate-500">{t('noLabelsOnTranscript', lang)}</span>
        )}
        {labels.map((label) => (
          <span
            key={label.id}
            className="inline-flex items-center gap-1 pl-2 pr-1 py-1 rounded-full text-xs font-medium border"
            style={chipStyle(label.color)}
          >
            {label.name}
            <button
              type="button"
              onClick={() => run(() => onRemove(label.id))}
              disabled={busy}
              className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-50"
              title={t('removeLabel', lang)}
              aria-label={`${t('removeLabel', lang)}: ${label.name}`}
            >
              ×
            </button>
          </span>
        ))}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="text-xs font-medium text-psy-light bg-psy-blue/10 border border-psy-blue/20 px-2 py-1 rounded-full hover:bg-psy-blue/20"
        >
          {open ? t('close', lang) : `+ ${t('addLabel', lang)}`}
        </button>
      </div>

      {open && (
        <div className="bg-dark-900 border border-white/5 rounded-xl p-4 space-y-4">
          {available.length > 0 && (
            <div>
              <div className="text-xs text-slate-500 mb-2">{t('existingLabels', lang)}</div>
              <div className="flex flex-wrap gap-1">
                {available.map((label) => (
                  <button
                    key={label.id}
                    type="button"
                    onClick={() => run(() => onAdd(label.id))}
                    disabled={busy}
                    className="px-2 py-1 rounded-full text-xs font-medium border transition-all hover:brightness-125 disabled:opacity-50"
                    style={chipStyle(label.color)}
                  >
                    + {label.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleCreate}>
            <div className="text-xs text-slate-500 mb-2">{t('newLabel', lang)}</div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('labelName', lang)}
                className="input-field text-sm flex-1 min-w-[8rem]"
              />
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-9 h-9 rounded-lg border-0 cursor-pointer bg-transparent"
                title={t('labelColor', lang)}
              />
              <button
                type="submit"
                disabled={busy || !name.trim()}
                className="text-xs font-semibold px-3 py-2 rounded-lg bg-psy-blue/10 border border-psy-blue/20 text-psy-light hover:bg-psy-blue/20 disabled:opacity-50 whitespace-nowrap"
              >
                {t('createAndAddLabel', lang)}
              </button>
            </div>
          </form>
        </div>
      )}

      {error && <div className="text-xs text-red-400">{error}</div>}
    </div>
  )
}
