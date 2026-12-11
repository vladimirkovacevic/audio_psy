import { useState, useCallback, useEffect, useRef } from 'react'
import TranscriptBox from './TranscriptBox'
import SummaryBox from './SummaryBox'
import LabelBadge from './LabelBadge'
import HistoryList from './HistoryList'
import NotesSection from './NotesSection'
import { t } from '../i18n'
import LanguageSelector from './LanguageSelector'
import logoSrc from '../assets/logo.jpg'

export default function Upload({ user, backendUrl, onLogout, lang, onChangeLang, summarySettings, onSettings }) {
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
  const [viewMode, setViewMode] = useState('home')
  const processTimerRef = useRef(null)
  const elapsedTimerRef = useRef(null)
  const justUploadedRef = useRef(false)
  const [labels, setLabels] = useState([])
  const [selectedLabel, setSelectedLabel] = useState(null)

  const fetchTranscripts = useCallback(async () => {
    if (justUploadedRef.current) {
      justUploadedRef.current = false
      return
    }
    setLoadingHistory(true)
    try {
      const response = await fetch(`${backendUrl}/api/transcripts?search=${encodeURIComponent(searchQuery)}&label=${selectedLabel?.id || ''}`, {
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
  }, [backendUrl, searchQuery, selectedLabel])

  const fetchLabels = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/labels`, {
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        const data = await response.json()
        setLabels(data)
      }
    } catch (e) {
      console.error('Failed to load labels', e)
    }
  }

  useEffect(() => {
    fetchLabels()
  }, [backendUrl])

  // Always fetch transcripts on mount (including when returning from settings)
  useEffect(() => {
    justUploadedRef.current = false
    setViewMode('home')
    setSelectedTranscript(null)
    setResult(null)
    setCompleted(false)
    setUploading(false)
    setProcessing(false)
    setUploadProgress(0)
    setProcessProgress(0)
    setStartTime(null)
    setElapsedTime('00:00:00')
    fetchTranscripts()
  }, [fetchTranscripts])

  // Elapsed time timer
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

  // Processing progress timer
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

    const formData = new FormData()
    formData.append('file', file)

    if (summarySettings?.instructions) {
      formData.append('summary_instructions', summarySettings.instructions)
    }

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
          justUploadedRef.current = true
          setTranscripts(prev => [data, ...prev])
          setProcessProgress(100)
          setProcessing(false)
          setCompleted(true)
          setResult(data)
          setSelectedTranscript(data)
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

    xhr.send(formData)
  }, [file, backendUrl, summarySettings])

  const handleRegenerateSummary = useCallback(async (transcriptText) => {
    setRegenerating(true)
    try {
      const formData = new FormData()
      formData.append('transcript_text', transcriptText)
      if (summarySettings?.instructions) {
        formData.append('summary_instructions', summarySettings.instructions)
      }

      const response = await fetch(`${backendUrl}/api/summarize`, {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setSelectedTranscript(prev => ({ ...prev, summary: data.summary }))
        setResult(prev => ({ ...prev, summary: data.summary }))
        setSummaryText(data.summary)
        return data.summary
      } else {
        console.error('Regenerate failed:', response.status)
        return null
      }
    } catch (e) {
      console.error('Regenerate error:', e)
      return null
    } finally {
      setRegenerating(false)
    }
  }, [backendUrl, summarySettings])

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
    if (!window.confirm(t('confirmDelete', lang))) return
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

  const handleToggleLabelOnTranscript = async (transcriptId, labelId) => {
    const transcript = transcripts.find(t => t.id === transcriptId)
    const hasLabel = transcript.labels?.some(l => l.id === labelId)
    
    try {
      if (hasLabel) {
        await fetch(`${backendUrl}/api/labels/${labelId}/transcripts/${transcriptId}`, {
          method: 'DELETE',
          headers: {
            Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
          },
        })
        setTranscripts(transcripts.map(t => t.id === transcriptId ? { ...t, labels: t.labels.filter(l => l.id !== labelId) } : t))
        if (selectedTranscript?.id === transcriptId) {
          setSelectedTranscript({ ...selectedTranscript, labels: selectedTranscript.labels.filter(l => l.id !== labelId) })
        }
      } else {
        await fetch(`${backendUrl}/api/labels/${labelId}/transcripts/${transcriptId}`, {
          method: 'POST',
          headers: {
            Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
          },
        })
        const label = labels.find(l => l.id === labelId)
        setTranscripts(transcripts.map(t => t.id === transcriptId ? { ...t, labels: [...(t.labels || []), label] } : t))
        if (selectedTranscript?.id === transcriptId) {
          setSelectedTranscript({ ...selectedTranscript, labels: [...(selectedTranscript.labels || []), label] })
        }
      }
    } catch (e) {
      console.error('Failed to toggle label on transcript', e)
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
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <img src={logoSrc} alt="Logo" className="w-10 h-10 rounded-lg object-cover" />
          <h1 className="text-4xl font-bold text-white mb-0 tracking-tight">
            {lang === 'sr' ? 'TerapAI' : 'TherapyAI'}
          </h1>
        </div>
        <p className="text-slate-400 text-sm">{t('appTagline', lang)}</p>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <button
            onClick={onSettings}
            className="bg-dark-900 border border-white/10 text-white px-3 py-2 rounded-lg hover:bg-white/10 transition-colors text-sm"
            title="Settings"
          >
            ⚙️
          </button>
          <span className="text-xs font-medium text-psy-light bg-psy-blue/10 px-3 py-1 rounded-full border border-psy-blue/20">
            {user}
          </span>
          <LanguageSelector lang={lang} onChange={onChangeLang} />
          <button
            onClick={onLogout}
            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
          >
            {t('logout', lang)}
          </button>
        </div>
      </div>

      {viewMode === 'transcript' && selectedTranscript && (
        <>
          <button
            onClick={() => { setViewMode('home'); setSelectedTranscript(null); setResult(null) }}
            className="mb-6 text-sm font-medium text-psy-light hover:text-psy-blue transition-colors flex items-center gap-1"
          >
            ← {t('backToTranscripts', lang)}
          </button>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <TranscriptBox transcript={selectedTranscript.transcript} lang={lang} />
            <SummaryBox
              summary={summaryText || selectedTranscript.summary}
              lang={lang}
              transcript={selectedTranscript.transcript}
              onRegenerate={handleRegenerateSummary}
              regenerating={regenerating}
              onRegeneratingChange={setRegenerating}
            />
          </div>

          <div className="glass-panel p-6">
            <h3 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">{t('sessionInfo', lang)}</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">{t('userLabel', lang)}:</span>
                <span className="text-white">{selectedTranscript.username}</span>
              </div>
              <div className="flex items-center gap-2 justify-end text-right">
                <span className="text-slate-500">{t('statusLabel', lang)}:</span>
                <span className="text-psy-light font-medium">{t('statusCompleted', lang)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">{t('dateLabel', lang)}:</span>
                <span className="text-white">{new Date(selectedTranscript.created_at).toLocaleString('sr-SP', { timeZone: 'Europe/Belgrade' })}</span>
              </div>
              <div className="flex items-center gap-2 justify-end text-right">
                <span className="text-slate-500">{t('nameLabel', lang)}:</span>
                <span className="text-white">{selectedTranscript.custom_name || selectedTranscript.filename}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">{t('audioDuration', lang)}:</span>
                <span className="text-white">
                  {selectedTranscript.audio_duration_seconds !== null && selectedTranscript.audio_duration_seconds !== undefined
                    ? `${Math.floor(selectedTranscript.audio_duration_seconds / 60)}:${String(Math.floor(selectedTranscript.audio_duration_seconds % 60)).padStart(2, '0')}`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-2 justify-end text-right">
                <span className="text-slate-500">{t('processingTime', lang)}:</span>
                <span className="text-white">
                  {selectedTranscript.processing_time_seconds !== null && selectedTranscript.processing_time_seconds !== undefined
                    ? `${selectedTranscript.processing_time_seconds}s`
                    : 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">{t('wordCount', lang)}:</span>
                <span className="text-white">{selectedTranscript.word_count ?? 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-slate-500 text-xs font-medium">Labels:</span>
                <div className="flex flex-wrap gap-1">
                  {selectedTranscript.labels?.map((label) => (
                    <LabelBadge key={label.id} label={label} onClick={() => handleToggleLabelOnTranscript(selectedTranscript.id, label.id)} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Notes section for this transcript */}
          <NotesSection
            user={user}
            backendUrl={backendUrl}
            lang={lang}
            transcriptId={selectedTranscript.id}
          />
        </>
      )}

      {viewMode === 'home' && (
        <>
          <div className="glass-panel p-6 mb-4">
            <form onSubmit={handleUpload} className="space-y-3">
              <div className="flex items-center gap-3">
                <label className="flex-1 block text-sm font-medium text-slate-300">
                  {t('selectAudio', lang)}
                </label>
                <span className="text-xs text-slate-500">{t('supportedFormats', lang)}</span>
              </div>
              <div className="relative">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="block w-full text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-psy-blue file:text-white hover:file:bg-psy-blue cursor-pointer"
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

              {(uploading || processing || completed) && startTime && (
                <div className="bg-dark-900 rounded-xl p-4 border border-white/5">
                  {uploading && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400 font-medium">{t('uploadingLabel', lang)}</span>
                        <span className="text-xs font-bold text-psy-light">{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-dark-800 rounded-full h-2">
                        <div
                          className="bg-psy-blue h-2 rounded-full transition-all duration-100"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {processing && !uploading && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400 font-medium">{t('transcribingLabel', lang)}</span>
                        <span className="text-xs font-bold text-psy-light">{processProgress}%</span>
                      </div>
                      <div className="w-full bg-dark-800 rounded-full h-2">
                        <div
                          className="bg-psy-blue h-2 rounded-full transition-all duration-100 animate-pulse"
                          style={{ width: `${processProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {completed && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-400 font-medium">{t('statusLabel', lang)}</span>
                        <span className="text-xs font-bold text-green-400">{t('done', lang)}</span>
                      </div>
                      <div className="w-full bg-dark-800 rounded-full h-2">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: "100%" }} />
                      </div>
                    </div>
                  )}
                  {(uploading || processing) && (
                    <div className="mt-3 pt-3 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">{t('elapsedTime', lang)}</span>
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
                {completed ? t('done', lang) : uploading ? t('uploading', lang) : processing ? t('processing', lang) : t('transcribeSummarize', lang)}
              </button>
            </form>
          </div>

          <HistoryList
            transcripts={transcripts}
            onSelect={handleSelectTranscript}
            onRename={handleRename}
            onDelete={handleDelete}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            lang={lang}
            backendUrl={backendUrl}
            labels={labels}
            setLabels={setLabels}
            selectedLabel={selectedLabel}
            setSelectedLabel={setSelectedLabel}
          />

          <NotesSection
            user={user}
            backendUrl={backendUrl}
            lang={lang}
          />
        </>
      )}
    </div>
  )
}
