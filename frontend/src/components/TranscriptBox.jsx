import { t } from '../i18n'
import ScrollArea from './ScrollArea'

export default function TranscriptBox({ transcript, lang }) {
  const copyTranscript = () => {
    navigator.clipboard.writeText(transcript)
  }

  return (
    <div className="glass-panel p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-light">📝</span>
          <h3 className="font-semibold text-white">{t('fullTranscript', lang)}</h3>
        </div>
        <button
          onClick={copyTranscript}
          className="btn-copy"
          title="Copy transcript"
        >
          {t('copy', lang)}
        </button>
      </div>
      <ScrollArea className="bg-dark-900/50 rounded-xl p-4 pr-6 border border-white/5">
        <pre className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap break-words font-mono">{transcript}</pre>
      </ScrollArea>
    </div>
  )
}
