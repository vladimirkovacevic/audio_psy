import { useState, useCallback, useEffect } from 'react'
import TranscriptBox from './TranscriptBox'
import SummaryBox from './SummaryBox'
import HistoryList from './HistoryList'
import NotesSection from './NotesSection'

export default function Upload({ user, backendUrl, onLogout }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [transcripts, setTranscripts] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTranscript, setSelectedTranscript] = useState(null)
  const [viewMode, setViewMode] = useState('home') // 'home' | 'transcript'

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

  const handleFileChange = (e) => {
    setFile(e.target.files[0])
    setError(null)
    setResult(null)
    setSelectedTranscript(null)
    setViewMode('home')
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
      setSelectedTranscript(data)
      setViewMode('transcript')
      // Refresh history
      fetchTranscripts()
    } catch (err) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      setUploading(false)
    }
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
        throw new Error('Rename failed')
      }
    } catch (e) {
      setError(e.message || 'Failed to rename')
    }
  }

  const handleDelete = async (id) => {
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
        throw new Error('Delete failed')
      }
    } catch (e) {
      setError(e.message || 'Failed to delete')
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
      }
    } catch (e) {
      setError('Failed to load transcript')
    }
  }

  const reset = () => {
    setFile(null)
    setError(null)
    setResult(null)
    setSelectedTranscript(null)
    setViewMode('home')
    setProgress(0)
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
                        onClick={() => { setFile(null); setError(null); setResult(null); setSelectedTranscript(null); setViewMode('home') }}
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
