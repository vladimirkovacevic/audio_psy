import { useState } from 'react'
import { t } from '../i18n'

export default function SummaryBox({ summary, lang, transcript, onRegenerate, regenerating = false, onRegeneratingChange }) {
  const [copyTooltip, setCopyTooltip] = useState(false)

  const copySummary = () => {
    navigator.clipboard.writeText(summary)
    setCopyTooltip(true)
    setTimeout(() => setCopyTooltip(false), 2000)
  }

  const handleRegenerate = async () => {
    if (!onRegenerate) return
    if (onRegeneratingChange) onRegeneratingChange(true)
    const newSummary = await onRegenerate(transcript)
    if (onRegeneratingChange) onRegeneratingChange(false)
    if (newSummary) {
      return newSummary
    }
  }

  const btnLabel = regenerating ? (lang === 'sr' ? 'Generisem...' : 'Generating...') : (lang === 'sr' ? 'Novi' : 'New')
  const btnDisabled = regenerating

  return (
    <div className="glass-panel p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-light">🧠</span>
          <h3 className="font-semibold text-white">{t('therapistSummary', lang)}</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={copySummary}
            className="btn-copy"
            title="Copy summary"
            disabled={regenerating}
          >
            {copyTooltip ? 'Sačuvano!' : t('copy', lang)}
          </button>
          <button
            onClick={handleRegenerate}
            className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
              regenerating
                ? 'bg-psy-blue/20 border-psy-blue/20 text-psy-blue cursor-not-allowed'
                : 'bg-psy-blue/10 border-psy-blue/20 text-psy-blue hover:text-psy-light hover:bg-psy-blue/20'
            }`}
            disabled={regenerating}
          >
            {btnLabel}
          </button>
        </div>
      </div>
      <div className="bg-dark-900/50 rounded-xl p-4 overflow-y-auto max-h-[60vh] border border-white/5">
        <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap font-mono">{summary}</div>
      </div>
    </div>
  )
}
