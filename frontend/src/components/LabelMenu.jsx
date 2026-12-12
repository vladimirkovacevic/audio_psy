import { useEffect, useState } from 'react'
import { t } from '../i18n'
import LabelBadge from './LabelBadge'

const DEFAULT_COLOR = '#287BCB'

const chipStyle = (color) => ({
  backgroundColor: color + '15',
  borderColor: color + '40',
  color,
})

// The 🏷️ button. Used identically for transcripts and notes.
export function LabelMenuButton({ open, onClick, lang }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick() }}
      aria-expanded={open}
      title={t('labels', lang)}
      className={open ? 'p-1 text-psy-light' : 'p-1 text-slate-400 hover:text-psy-light'}
    >
      🏷️
    </button>
  )
}

// The menu itself. It is rendered inline, under the item it belongs to (not as a
// floating popover), so it can't be covered by other panels and works on phones.
//
// Every action handler resolves to true on success, otherwise to an error string.
//  - click a label: assign it to / remove it from THIS item
//  - 🗑 next to a label: delete the label everywhere (asks first)
//  - form: create a new label (name + color) and assign it to this item
export function LabelMenuPanel({ assigned = [], allLabels = [], onAdd, onRemove, onCreate, onDelete, onClose, lang }) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(DEFAULT_COLOR)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!onClose) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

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

  const isAssigned = (labelId) => assigned.some((l) => l.id === labelId)

  const toggle = (label) => run(() => (isAssigned(label.id) ? onRemove(label.id) : onAdd(label)))

  const deleteEverywhere = (label) => {
    if (!window.confirm(t('confirmDeleteLabel', lang).replace('{name}', label.name))) return
    run(() => onDelete(label.id))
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
    <div
      className="bg-dark-900/60 border border-white/10 rounded-xl p-4 space-y-4 cursor-default"
      onClick={(e) => e.stopPropagation()}
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{t('labels', lang)}</span>
          {onClose && (
            <button type="button" onClick={onClose} className="text-xs text-slate-400 hover:text-white px-1">
              {t('close', lang)} ✕
            </button>
          )}
        </div>

        {allLabels.length === 0 ? (
          <div className="text-xs text-slate-500">{t('noLabelsAvailable', lang)}</div>
        ) : (
          <>
            <div className="flex flex-wrap gap-x-3 gap-y-2">
              {allLabels.map((label) => {
                const on = isAssigned(label.id)
                return (
                  <span key={label.id} className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => toggle(label)}
                      disabled={busy}
                      aria-pressed={on}
                      className={on ? 'px-2 py-1 rounded-full text-xs font-medium border transition-all bg-white/20 border-white text-white disabled:opacity-50' : 'px-2 py-1 rounded-full text-xs font-medium border transition-all hover:brightness-125 disabled:opacity-50'}
                      style={on ? undefined : chipStyle(label.color)}
                    >
                      {on ? '✓ ' : ''}{label.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEverywhere(label)}
                      disabled={busy}
                      className="p-1 text-xs text-slate-500 hover:text-red-400 disabled:opacity-50"
                      title={t('deleteLabel', lang)}
                      aria-label={`${t('deleteLabel', lang)}: ${label.name}`}
                    >
                      🗑️
                    </button>
                  </span>
                )
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">{t('labelMenuHint', lang)}</p>
          </>
        )}
      </div>

      <form onSubmit={handleCreate}>
        <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">{t('newLabel', lang)}</div>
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

      {error && <div className="text-xs text-red-400">{error}</div>}
    </div>
  )
}

// Self-contained version (assigned labels + button + menu) for the transcript page.
export default function LabelMenu({ assigned = [], lang, ...handlers }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {assigned.filter(Boolean).map((label) => (
          <LabelBadge key={label.id} label={label} />
        ))}
        <LabelMenuButton open={open} onClick={() => setOpen((o) => !o)} lang={lang} />
      </div>
      {open && (
        <div className="mt-3">
          <LabelMenuPanel assigned={assigned} lang={lang} onClose={() => setOpen(false)} {...handlers} />
        </div>
      )}
    </div>
  )
}
