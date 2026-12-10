import { useState, useCallback, useEffect, useRef } from 'react'
import TranscriptBox from './TranscriptBox'
import SummaryBox from './SummaryBox'
import HistoryList from './HistoryList'
import NotesSection from './NotesSection'

export default function Upload({ user, backendUrl, onLogout }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [processProgress, setProcessProgress] = useState(0)
  const [startTime, setStartTime] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [transcripts, setTranscripts] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTranscript, setSelectedTranscript] = useState(null)
  const [viewMode, setViewMode] = useState('home') // 'home' | 'transcript'
  const timerRef = useRef(null)

  const fetchTranscripts = useCallback(async () => {
    setLoadingHistory(true)
    try {
      const response = await fetch(`${backendUrl}/api/transcripts?search=${encodeURIComponent(searchQuery)}`, {
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        const data = await response.json()
        setTranscripts(data)
      }
    } catch (e) {
      console.error('Failed to load transcripts', e)
    } finally {
      setLoadingHistory(false)
    }
  }, [backendUrl, searchQuery])

  useEffect(() => {
    fetchTranscripts()
  }, [fetchTranscripts])

  // Timer for elapsed time
  useEffect(() => {
    if (startTime) {
      timerRef.current = setInterval(() => {}, 1000)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [startTime])

  const getElapsedTime = () => {
    if (!startTime) return '00:00:00'
    const now = new Date()
    const diffMs = now - new Date(startTime)
    const totalSeconds = Math.floor(diffMs / 1000)
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = totalSeconds % 60
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const handleFileChange = (e) => {
    setFile(e.target.files[0])
    setError(null)
    setResult(null)
    setSelectedTranscript(null)
    setViewMode('home')
    setUploadProgress(0)
    setProcessProgress(0)
    setStartTime(null)
  }

  const handleUpload = useCallback(async (e) => {
    e.preventDefault()
    if (!file) return

    setUploading(true)
    setProcessing(false)
    setUploadProgress(0)
    setProcessProgress(0)
    setError(null)
    setResult(null)
    setStartTime(new Date())

    // Use XMLHttpRequest to track upload progress
    const xhr = new XMLHttpRequest()

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        const percentComplete = Math.round((event.loaded / event.total) * 100)
        setUploadProgress(percentComplete)
      }
    })

    xhr.addEventListener('load', () => {
      setUploadProgress(100)
      setUploading(false)
      setProcessing(true)
      setProcessProgress(10) // Start processing

      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText)
          setProcessProgress(100)
          setProcessing(false)
          setResult(data)
          setSelectedTranscript(data)
          setViewMode('transcript')
          fetchTranscripts()
        } catch (parseErr) {
          console.error('Parse error:', parseErr)
          setProcessing(false)
          setUploading(false)
        }
      } else {
        console.error('Upload failed with status:', xhr.status, xhr.responseText)
        setProcessing(false)
        setUploading(false)
      }
    })

    xhr.addEventListener('error', () => {
      setUploading(false)
      setProcessing(false)
      setUploadProgress(0)
      setProcessProgress(0)
      console.error('Network error during upload')
    })

    xhr.addEventListener('abort', () => {
      setUploading(false)
      setProcessing(false)
      setUploadProgress(0)
      setProcessProgress(0)
    })

    xhr.open('POST', `${backendUrl}/api/process`, true)
    xhr.setRequestHeader('Authorization', 'Basic ' + btoa('kat' + ':' + 'Individuacij4'))

    const formData = new FormData()
    formData.append('file', file)

    xhr.send(formData)
  }, [file, backendUrl, fetchTranscripts])

  const handleRename = async (id, newName) => {
    try {
      const response = await fetch(`${backendUrl}/api/transcripts/${id}/name`, {
        method: 'PUT',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: newName }),
      })
      if (response.ok) {
        fetchTranscripts()
        if (selectedTranscript?.id === id) {
          setSelectedTranscript({ ...selectedTranscript, custom_name: newName })
        }
      } else {
        console.error('Rename failed')
      }
    } catch (e) {
      console.error('Rename error:', e)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transcript?')) return
    try {
      const response = await fetch(`${backendUrl}/api/transcripts/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        setTranscripts(transcripts.filter(t => t.id !== id))
        if (selectedTranscript?.id === id) {
          setSelectedTranscript(null)
          setViewMode('home')
        }
      } else {
        console.error('Delete failed')
      }
    } catch (e) {
      console.error('Delete error:', e)
    }
  }

  const handleSelectTranscript = async (t) => {
    try {
      const response = await fetch(`${backendUrl}/api/transcripts/${t.id}`, {
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        const data = await response.json()
        setResult(data)
        setSelectedTranscript(data)
        setViewMode('transcript')
      } else {
        console.error('Load transcript failed')
      }
    } catch (e) {
      console.error('Load transcript error:', e)
    }
  }

  const reset = () => {
    setFile(null)
    setError(null)
    setResult(null)
    setSelectedTranscript(null)
    setViewMode('home')
    setUploadProgress(0)
    setProcessProgress(0)
    setStartTime(null)
    setUploading(false)
    setProcessing(false)
  }

  const [progress, setProgress] = useState(0)

  const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/m4a', 'audio/webm', 'audio/flac', 'audio/aac']

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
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

      {viewMode === 'transcript' && selectedTranscript && (
        <>
          <button
            onClick={() => { setViewMode('home'); setSelectedTranscript(null); setResult(null) }}
            className="mb-6 text-sm font-medium text-psy-400 hover:text-psy-300 transition-colors flex items-center gap-1"
          >
            ← Back to transcripts
          </button>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <TranscriptBox transcript={selectedTranscript.transcript} />
            <SummaryBox summary={selectedTranscript.summary} />
          </div>

          <div className="glass-panel p-6">
            <h3 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">Session info</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">User:</span>
                <span className="text-white">{selectedTranscript.username}</span>
              </div>
              <div className="flex items-center gap-2 justify-end text-right">
                <span className="text-slate-500">Status:</span>
                <span className="text-psy-400 font-medium">Completed</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Date:</span>
                <span className="text-white">{new Date(selectedTranscript.created_at).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2 justify-end text-right">
                <span className="text-slate-500">Name:</span>
                <span className="text-white">{selectedTranscript.custom_name || selectedTranscript.filename}</span>
              </div>
            </div>
          </div>
        </>
      )}

      {viewMode === 'home' && (
        <>
          {/* Upload card */}
          <div className="glass-panel p-6 mb-8">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-psy-500/10 text-psy-400 rounded-2xl mb-3">
                <span className="text-xl">📁</span>
              </div>
              <h2 className="text-lg font-semibold text-white">Upload audio file</h2>
              <p className="text-slate-400 text-sm mt-1">Serbian or English — file is processed in memory and deleted immediately</p>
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
                        onClick={() => { setFile(null); setError(null); setResult(null); setSelectedTranscript(null); setViewMode('home'); setUploadProgress(0); setProcessProgress(0); setStartTime(null); setUploading(false); setProcessing(false) }}
                        className="text-slate-400 hover:text-white"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Supported: MP3, WAV, OGG, MP4, M4A, WebM, FLAC, AAC (max 200MB)
                </p>
              </div>

              {/* Progress indicators */}
              {(uploading || processing) && (
                <div className="space-y-3">
                  <div className="bg-dark-900 rounded-xl p-4 border border-white/5">
                    {uploading && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-slate-400 font-medium">Uploading</span>
                          <span className="text-xs font-bold text-psy-400">{uploadProgress}%</span>
                        </div>
                        <div className="w-full bg-dark-800 rounded-full h-2">
                          <div
                            className="bg-psy-600 h-2 rounded-full transition-all duration-100"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                    {processing && !uploading && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-slate-400 font-medium">Transcribing & analyzing</span>
                          <span className="text-xs font-bold text-psy-400">{processProgress}%</span>
                        </div>
                        <div className="w-full bg-dark-800 rounded-full h-2">
                          <div
                            className="bg-psy-500 h-2 rounded-full transition-all duration-100 animate-pulse"
                            style={{ width: `${processProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                    {startTime && (
                      <div className="mt-2 pt-2 border-t border-white/5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-400">Elapsed time</span>
                          <span className="text-xs font-mono text-white">{getElapsedTime()}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={!file || uploading || processing}
                className="btn-primary"
              >
                {uploading ? 'Uploading...' : processing ? 'Processing...' : 'Transcribe & Summarize'}
              </button>
            </form>
          </div>

          {/* History list */}
          <HistoryList
            transcripts={transcripts}
            onSelect={handleSelectTranscript}
            onRename={handleRename}
            onDelete={handleDelete}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />

          {/* Personal notes */}
          <NotesSection user={user} backendUrl={backendUrl} />
        </>
      )}
    </div>
  )
}
