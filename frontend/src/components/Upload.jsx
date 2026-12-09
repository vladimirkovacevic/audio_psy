import { useState, useCallback } from 'react'
import TranscriptBox from './TranscriptBox'
import SummaryBox from './SummaryBox'

export default function Upload({ user, backendUrl, onLogout }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState(0)

  const handleFileChange = (e) => {
    setFile(e.target.files[0])
    setError(null)
    setResult(null)
  }

  const handleUpload = useCallback(async (e) => {
    e.preventDefault()
    if (!file) return

    setUploading(true)
    setError(null)
    setResult(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch(`${backendUrl}/api/process`, {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
        body: formData,
      })

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.detail || `Upload failed (${response.status})`)
      }

      const data = await response.json()
      setResult(data)
    } catch (err) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      setUploading(false)
    }
  }, [file, backendUrl])

  const reset = () => {
    setFile(null)
    setError(null)
    setResult(null)
    setProgress(0)
  }

  const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/m4a', 'audio/webm', 'audio/flac', 'audio/aac']

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Audio Psy</h1>
          <p className="text-slate-400">Transcription & psychotherapist summary</p>
        </div>
        <div className="flex items-center gap-4 mt-4 md:mt-0">
          <span className="text-xs font-medium text-psy-400 bg-psy-500/10 px-3 py-1 rounded-full border border-psy-500/20">
            User: {user}
          </span>
          <button
            onClick={onLogout}
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            Log out
          </button>
        </div>
      </div>

      {/* Upload card */}
      <div className="glass-panel p-8 mb-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-psy-500/10 text-psy-400 rounded-3xl mb-4">
            <span className="text-2xl">📁</span>
          </div>
          <h2 className="text-xl font-semibold text-white">Upload audio file</h2>
          <p className="text-slate-400 mt-2">Serbian or English — file is processed in memory and deleted immediately</p>
        </div>

        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">
              Select audio file
            </label>
            <div className="relative">
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
                className="block w-full text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-psy-600 file:text-white hover:file:bg-psy-500 cursor-pointer"
              />
              {file && (
                <div className="absolute inset-0 flex items-center pl-4 pointer-events-none">
                  <span className="text-sm text-slate-300 truncate pr-4">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => { setFile(null); setError(null); setResult(null) }}
                    className="text-slate-400 hover:text-white"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Supported: MP3, WAV, OGG, MP4, M4A, WebM, FLAC, AAC
            </p>
          </div>

          <button
            type="submit"
            disabled={!file || uploading}
            className="btn-primary"
          >
            {uploading ? 'Transcribing & analyzing...' : 'Transcribe & Summarize'}
          </button>
        </form>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-6 py-4 rounded-xl mb-6">
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <TranscriptBox transcript={result.transcript} />
            <SummaryBox summary={result.summary} />
          </div>

          <div className="glass-panel p-6">
            <h3 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">Session info</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">User:</span>
                <span className="text-white">{result.username}</span>
              </div>
              <div className="flex items-center gap-2 justify-end text-right">
                <span className="text-slate-500">Status:</span>
                <span className="text-psy-400 font-medium">Completed</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
