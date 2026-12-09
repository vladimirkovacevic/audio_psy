export default function TranscriptBox({ transcript }) {
  const copyTranscript = () => {
    navigator.clipboard.writeText(transcript)
  }

  return (
    <div className="glass-panel p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-400">📝</span>
          <h3 className="font-semibold text-white">Full transcript</h3>
        </div>
        <button
          onClick={copyTranscript}
          className="btn-copy"
          title="Copy transcript"
        >
          Copy
        </button>
      </div>
      <div className="bg-dark-900/50 rounded-xl p-4 overflow-x-auto max-h-[60vh] overflow-y-auto border border-white/5">
        <pre className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap font-mono">{transcript}</pre>
      </div>
    </div>
  )
}
