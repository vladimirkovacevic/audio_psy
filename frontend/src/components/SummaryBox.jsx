import { useState } from 'react'
import { t } from '../i18n'
import ScrollArea from './ScrollArea'

// onGenerate() generates the summary on the server (which also saves it) and
// resolves to true on success. The same call serves "generate" when the recording
// was uploaded without a summary and "new" when replacing an existing one.
export default function SummaryBox({ summary, lang, onGenerate, generating = false }) {
  const [copyTooltip, setCopyTooltip] = useState(false)
  const [failed, setFailed] = useState(false)
  const hasSummary = !!summary && summary.trim().length > 0

  const copySummary = () => {
    navigator.clipboard.writeText(summary)
    setCopyTooltip(true)
    setTimeout(() => setCopyTooltip(false), 2000)
  }

  const handleGenerate = async () => {
    if (!onGenerate || generating) return
    // A new summary permanently replaces the saved one.
    if (hasSummary && !window.confirm(t('confirmRegenerateSummary', lang))) return
    setFailed(false)
    const ok = await onGenerate()
    if (!ok) setFailed(true)
  }

  return (
    <div className="glass-panel p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-light">🧠</span>
          <h3 className="font-semibold text-white">{t('therapistSummary', lang)}</h3>
        </div>
        {hasSummary && (
          <div className="flex items-center gap-2">
            <button
              onClick={copySummary}
              className="btn-copy"
              title="Copy summary"
              disabled={generating}
            >
              {copyTooltip ? 'Sačuvano!' : t('copy', lang)}
            </button>
            <button
              onClick={handleGenerate}
              className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                generating
                  ? 'bg-psy-blue/20 border-psy-blue/20 text-psy-blue cursor-not-allowed'
                  : 'bg-psy-blue/10 border-psy-blue/20 text-psy-blue hover:text-psy-light hover:bg-psy-blue/20'
              }`}
              disabled={generating}
            >
              {generating ? t('generatingSummary', lang) : t('newSummary', lang)}
            </button>
          </div>
        )}
      </div>

      {hasSummary ? (
        <ScrollArea className="bg-dark-900/50 rounded-xl p-4 pr-6 border border-white/5">
          <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap break-words font-mono">{summary}</div>
        </ScrollArea>
      ) : (
        <div className="bg-dark-900/50 rounded-xl p-6 border border-white/5 text-center">
          <p className="text-sm text-slate-400 mb-4">{t('noSummaryYet', lang)}</p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="btn-primary w-auto px-6"
          >
            {generating ? t('generatingSummary', lang) : t('generateSummary', lang)}
          </button>
        </div>
      )}

      {failed && (
        <div className="mt-3 text-sm text-red-400">{t('summaryFailed', lang)}</div>
      )}
    </div>
  )
}
