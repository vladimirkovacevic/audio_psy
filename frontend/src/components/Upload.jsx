import { useState, useCallback, useEffect, useRef } from 'react'
import TranscriptBox from './TranscriptBox'
import SummaryBox from './SummaryBox'
import HistoryList from './HistoryList'
import NotesSection from './NotesSection'

export default function Upload({ user, backendUrl, onLogout }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [processProgress, setProcessProgress] = useState(0)
  const [startTime, setStartTime] = useState(null)
  const [elapsedTime, setElapsedTime] = useState('00:00:00')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [transcripts, setTranscripts] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTranscript, setSelectedTranscript] = useState(null)
  const [viewMode, setViewMode] = useState('home') // 'home' | 'transcript'
  const processTimerRef = useRef(null)
  const elapsedTimerRef = useRef(null)
  const justUploadedRef = useRef(false)

  const fetchTranscripts = useCallback(async () => {
    // Don't overwrite local state if we just uploaded
    if (justUploadedRef.current) {
      justUploadedRef.current = false
      return
    }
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

  // Continuous elapsed time timer - runs while upload/processing/completed is active
  useEffect(() => {
    if (!startTime) {
      if (elapsedTimerRef.current) {
        clearInterval(elapsedTimerRef.current)
        elapsedTimerRef.current = null
      }
      return
    }

    elapsedTimerRef.current = setInterval(() => {
      const now = new Date()
      const diffMs = now - new Date(startTime)
      const totalSeconds = Math.floor(diffMs / 1000)
      const h = Math.floor(totalSeconds / 3600)
      const m = Math.floor((totalSeconds % 3600) / 60)
      const s = totalSeconds % 60
      setElapsedTime(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`)
    }, 1000)

    return () => {
      if (elapsedTimerRef.current) {
        clearInterval(elapsedTimerRef.current)
        elapsedTimerRef.current = null
      }
    }
  }, [startTime])

  // Simulated processing progress timer (backend responds synchronously, so we simulate steps)
  useEffect(() => {
    if (!processing || processTimerRef.current) return

    let progress = 20
    processTimerRef.current = setInterval(() => {
      progress += 15
      if (progress >= 95) {
        progress = 95
        clearInterval(processTimerRef.current)
        processTimerRef.current = null
      }
      setProcessProgress(progress)
    }, 800)

    return () => {
      if (processTimerRef.current) {
        clearInterval(processTimerRef.current)
        processTimerRef.current = null
      }
    }
  }, [processing])

  const handleFileChange = (e) => {
    setFile(e.target.files[0])
    setError(null)
    setResult(null)
    setSelectedTranscript(null)
    setViewMode('home')
    setUploadProgress(0)
    setProcessProgress(0)
    setStartTime(null)
    setElapsedTime('00:00:00')
    setCompleted(false)
    setUploading(false)
    setProcessing(false)
    justUploadedRef.current = false
  }

  const handleUpload = useCallback(async (e) => {
    e.preventDefault()
    if (!file) return

    setUploading(true)
    setProcessing(false)
    setCompleted(false)
    setUploadProgress(0)
    setProcessProgress(0)
    setError(null)
    setResult(null)
    setElapsedTime('00:00:00')
    setStartTime(new Date())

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
      setProcessProgress(20)

      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText)
          // Mark as just uploaded so useEffect doesn't overwrite
          justUploadedRef.current = true
          // Add new transcript to list immediately
          setTranscripts(prev => [data, ...prev])
          setProcessProgress(100)
          setProcessing(false)
          setCompleted(true)
          setResult(data)
          setSelectedTranscript(data)
          // Show transcript view immediately
          setViewMode('transcript')
        } catch (parseErr) {
          console.error('Parse error:', parseErr)
          setProcessing(false)
          setCompleted(true)
          setViewMode('transcript')
        }
      } else {
        console.error('Upload failed with status:', xhr.status, xhr.responseText)
        setProcessing(false)
        setCompleted(true)
        setViewMode('transcript')
      }
    })

    xhr.addEventListener('error', () => {
      setUploading(false)
      setProcessing(false)
      setCompleted(true)
      setUploadProgress(0)
      setProcessProgress(0)
      setViewMode('transcript')
      console.error('Network error during upload')
    })

    xhr.addEventListener('abort', () => {
      setUploading(false)
      setProcessing(false)
      setCompleted(true)
      setUploadProgress(0)
      setProcessProgress(0)
      setViewMode('transcript')
    })

    xhr.open('POST', `${backendUrl}/api/process`, true)
    xhr.setRequestHeader('Authorization', 'Basic ' + btoa('kat' + ':' + 'Individuacij4'))

    const formData = new FormData()
    formData.append('file', file)

    xhr.send(formData)
  }, [file, backendUrl])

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
    setElapsedTime('00:00:00')
    setCompleted(false)
    setUploading(false)
    setProcessing(false)
    justUploadedRef.current = false
    if (processTimerRef.current) {
      clearInterval(processTimerRef.current)
      processTimerRef.current = null
    }
    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current)
      elapsedTimerRef.current = null
    }
  }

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
                <span className="text-white">{new Date(selectedTranscript.created_at).toLocaleString('sr-SP', { timeZone: 'Europe/Belgrade' })}</span>
              </div>
              <div className="flex items-center gap-2 justify-end text-right">
                <span className="text-slate-500">Name:</span>
                <span className="text-white">{selectedTranscript.custom_name || selectedTranscript.filename}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Audio duration:</span>
                <span className="text-white">
                  {selectedTranscript.audio_duration_seconds !== null && selectedTranscript.audio_duration_seconds !== undefined
                    ? `${Math.floor(selectedTranscript.audio_duration_seconds / 60)}:${String(Math.floor(selectedTranscript.audio_duration_seconds % 60)).padStart(2, '0')}`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-2 justify-end text-right">
                <span className="text-slate-500">Processing time:</span>
                <span className="text-white">
                  {selectedTranscript.processing_time_seconds !== null && selectedTranscript.processing_time_seconds !== undefined
                    ? `${selectedTranscript.processing_time_seconds}s`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Word count:</span>
                <span className="text-white">{selectedTranscript.word_count ?? 'N/A'}</span>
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
                        onClick={reset}
                        className="text-slate-400 hover:text-white"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Supported: MP3, WAV, OGG, MP4, M4A, WebM, FLAC, AAC (max 100MB)
                </p>
              </div>

              {/* Progress indicators */}
              {(uploading || processing || completed) && startTime && (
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
                  {completed && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400 font-medium">Status</span>
                        <span className="text-xs font-bold text-green-400">Done</span>
                      </div>
                      <div className="w-full bg-dark-800 rounded-full h-2">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: "100%" }} />
                      </div>
                    </div>
                  )}
                  {(uploading || processing) && (
                    <div className="mt-3 pt-3 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">Elapsed time</span>
                        <span className="text-xs font-mono text-white">{elapsedTime}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={!file || uploading || processing || completed}
                className="btn-primary"
              >
                {completed ? 'Done' : uploading ? 'Uploading...' : processing ? 'Processing...' : 'Transcribe & Summarize'}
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
