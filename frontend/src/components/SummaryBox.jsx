import { t } from '../i18n'

export default function SummaryBox({ summary, lang }) {
  const copySummary = () => {
    navigator.clipboard.writeText(summary)
  }

  return (
    <div className="glass-panel p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-light">🧠</span>
          <h3 className="font-semibold text-white">{t('therapistSummary', lang)}</h3>
        </div>
        <button
          onClick={copySummary}
          className="btn-copy"
          title="Copy summary"
        >
          {t('copy', lang)}
        </button>
      </div>
      <div className="bg-dark-900/50 rounded-xl p-4 overflow-y-auto max-h-[60vh] border border-white/5">
        <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap font-mono">{summary}</div>
      </div>
    </div>
  )
}
