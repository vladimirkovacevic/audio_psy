import { useState, useCallback, useEffect, useRef } from 'react'
import TranscriptBox from './TranscriptBox'
import SummaryBox from './SummaryBox'
import HistoryList from './HistoryList'
import NotesSection from './NotesSection'
import LabelMenu from './LabelMenu'
import { t } from '../i18n'
import { authHeaders, getAuthHeader } from '../auth'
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
  // Summaries are optional: skipping them makes uploads faster. Off by default.
  const [withSummary, setWithSummary] = useState(false)
  // Id of the transcript whose summary is currently being generated.
  const [summaryBusyId, setSummaryBusyId] = useState(null)

  const fetchTranscripts = useCallback(async () => {
    if (justUploadedRef.current) {
      justUploadedRef.current = false
      return
    }
    setLoadingHistory(true)
    try {
      const response = await fetch(`${backendUrl}/api/transcripts?search=${encodeURIComponent(searchQuery)}&label=${selectedLabel?.id || ''}`, {
        headers: {
          ...authHeaders(),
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
          ...authHeaders(),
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

  // While the server works there is no real progress to report (it is one request),
  // so the bar follows an estimate based on past runs (~3 s per MB plus a few seconds).
  // It eases towards 95% and only reaches 100% when the result actually arrives.
  useEffect(() => {
    if (!processing) return undefined

    const sizeMb = file ? file.size / (1024 * 1024) : 1
    const expectedSeconds = 3 + 3 * sizeMb
    const tau = expectedSeconds / 2.5
    const began = Date.now()

    setProcessProgress(0)
    const timer = setInterval(() => {
      const elapsed = (Date.now() - began) / 1000
      setProcessProgress(Math.min(95, Math.round(95 * (1 - Math.exp(-elapsed / tau)))))
    }, 500)

    return () => clearInterval(timer)
  }, [processing, file])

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

    formData.append('generate_summary', String(withSummary))
    if (withSummary && summarySettings?.instructions) {
      formData.append('summary_instructions', summarySettings.instructions)
    }

    const xhr = new XMLHttpRequest()

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        const percentComplete = Math.round((event.loaded / event.total) * 100)
        setUploadProgress(percentComplete)
      }
    })

    // Stay on the page and show what went wrong, ready for another try.
    const failUpload = (message) => {
      setUploading(false)
      setProcessing(false)
      setCompleted(false)
      setUploadProgress(0)
      setProcessProgress(0)
      setStartTime(null)
      setError(message)
    }

    // The whole file has been sent: from here on the server is transcribing it. The
    // request's own 'load' event only fires once the server has answered.
    xhr.upload.addEventListener('load', () => {
      setUploadProgress(100)
      setUploading(false)
      setProcessing(true)
    })

    xhr.addEventListener('load', () => {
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
          failUpload(t('processingFailed', lang))
        }
      } else {
        console.error('Upload failed with status:', xhr.status, xhr.responseText)
        let detail = `HTTP ${xhr.status}`
        try {
          const body = JSON.parse(xhr.responseText)
          if (typeof body.detail === 'string') detail = body.detail
        } catch (e) {
          // not JSON; keep the status code
        }
        failUpload(`${t('processingFailed', lang)}: ${detail}`)
      }
    })

    xhr.addEventListener('error', () => {
      console.error('Network error during upload')
      failUpload(t('networkError', lang))
    })

    xhr.addEventListener('abort', () => {
      failUpload(null)
    })

    xhr.open('POST', `${backendUrl}/api/process`, true)
    xhr.setRequestHeader('Authorization', getAuthHeader())

    xhr.send(formData)
  }, [file, backendUrl, summarySettings, withSummary, lang])

  // Generates the summary for a stored transcript. The server saves it, so it is
  // still there next time the transcript is opened. Resolves to true on success.
  const handleGenerateSummary = useCallback(async (transcriptId) => {
    setSummaryBusyId(transcriptId)
    try {
      const instructions = summarySettings?.instructions
      const formData = new FormData()
      if (instructions) formData.append('summary_instructions', instructions)

      const response = await fetch(`${backendUrl}/api/transcripts/${transcriptId}/summary`, {
        method: 'POST',
        headers: { ...authHeaders() },
        body: instructions ? formData : undefined,
      })
      if (!response.ok) {
        console.error('Generate summary failed:', response.status)
        return false
      }
      const data = await response.json()
      // The user may have opened another transcript meanwhile; only update the same one.
      setSelectedTranscript(prev => (prev && prev.id === transcriptId ? { ...prev, summary: data.summary } : prev))
      setResult(prev => (prev && prev.id === transcriptId ? { ...prev, summary: data.summary } : prev))
      return true
    } catch (e) {
      console.error('Generate summary error:', e)
      return false
    } finally {
      setSummaryBusyId(prev => (prev === transcriptId ? null : prev))
    }
  }, [backendUrl, summarySettings])

  const handleRename = async (id, newName) => {
    try {
      const response = await fetch(`${backendUrl}/api/transcripts/${id}/name`, {
        method: 'PUT',
        headers: {
          ...authHeaders(),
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
          ...authHeaders(),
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
          ...authHeaders(),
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

  // Apply a label change to both the open transcript and the history list.
  // Label handlers return true on success, otherwise an error description.
  const updateTranscriptLabels = (transcriptId, updater) => {
    setTranscripts(prev => prev.map(tr => tr.id === transcriptId ? { ...tr, labels: updater(tr.labels || []) } : tr))
    setSelectedTranscript(prev => prev && prev.id === transcriptId ? { ...prev, labels: updater(prev.labels || []) } : prev)
  }

  const addLabelToTranscript = async (transcriptId, label) => {
    try {
      const response = await fetch(`${backendUrl}/api/labels/${label.id}/transcripts/${transcriptId}`, {
        method: 'POST',
        headers: { ...authHeaders() },
      })
      if (!response.ok) return `HTTP ${response.status} ${(await response.text()).slice(0, 200)}`
      updateTranscriptLabels(transcriptId, ls => ls.some(l => l.id === label.id) ? ls : [...ls, label])
      return true
    } catch (e) {
      console.error('Failed to add label to transcript', e)
      return e.message || String(e)
    }
  }

  const removeLabelFromTranscript = async (transcriptId, labelId) => {
    try {
      const response = await fetch(`${backendUrl}/api/labels/${labelId}/transcripts/${transcriptId}`, {
        method: 'DELETE',
        headers: { ...authHeaders() },
      })
      if (!response.ok) return `HTTP ${response.status} ${(await response.text()).slice(0, 200)}`
      updateTranscriptLabels(transcriptId, ls => ls.filter(l => l.id !== labelId))
      return true
    } catch (e) {
      console.error('Failed to remove label from transcript', e)
      return e.message || String(e)
    }
  }

  // Creates a label (or returns the existing one with the same name, since the
  // backend doesn't enforce unique names). Throws on failure.
  const createLabel = async (name, color) => {
    const existing = labels.find(l => l.name.trim().toLowerCase() === name.trim().toLowerCase())
    if (existing) return existing
    const response = await fetch(`${backendUrl}/api/labels`, {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, color }),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status} ${(await response.text()).slice(0, 200)}`)
    const label = await response.json()
    setLabels(prev => [...prev, label].sort((x, y) => x.name.localeCompare(y.name)))
    return label
  }

  const createLabelForTranscript = async (transcriptId, name, color) => {
    try {
      const label = await createLabel(name, color)
      return addLabelToTranscript(transcriptId, label)
    } catch (e) {
      console.error('Failed to create label', e)
      return e.message || String(e)
    }
  }

  // Deletes a label everywhere: from the label list, every transcript, and the filter.
  const deleteLabel = async (labelId) => {
    try {
      const response = await fetch(`${backendUrl}/api/labels/${labelId}`, {
        method: 'DELETE',
        headers: { ...authHeaders() },
      })
      if (!response.ok) return `HTTP ${response.status} ${(await response.text()).slice(0, 200)}`
      const without = (ls) => (ls || []).filter(l => l.id !== labelId)
      setLabels(prev => prev.filter(l => l.id !== labelId))
      setTranscripts(prev => prev.map(tr => (tr.labels ? { ...tr, labels: without(tr.labels) } : tr)))
      setSelectedTranscript(prev => (prev && prev.labels ? { ...prev, labels: without(prev.labels) } : prev))
      setSelectedLabel(prev => (prev && prev.id === labelId ? null : prev))
      return true
    } catch (e) {
      console.error('Failed to delete label', e)
      return e.message || String(e)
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
    <div className="max-w-4xl mx-auto px-3 py-4 sm:px-4 sm:py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <img src={logoSrc} alt="Logo" className="w-10 h-10 rounded-lg object-cover" />
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-0 tracking-tight">
            {lang === 'sr' ? 'TerapAI' : 'TherapyAI'}
          </h1>
        </div>
        <p className="text-slate-400 text-sm my-2 md:my-0">{t('appTagline', lang)}</p>
        <div className="flex flex-wrap items-center gap-3 mt-2 md:mt-0">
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
          <div className="flex flex-col gap-6 mb-8">
            <TranscriptBox transcript={selectedTranscript.transcript} lang={lang} />
            <SummaryBox
              key={selectedTranscript.id}
              summary={selectedTranscript.summary}
              lang={lang}
              onGenerate={() => handleGenerateSummary(selectedTranscript.id)}
              generating={summaryBusyId === selectedTranscript.id}
            />
          </div>

          <NotesSection
            labels={labels}
            onCreateLabel={createLabel}
            onDeleteLabel={deleteLabel}
            user={user}
            backendUrl={backendUrl}
            lang={lang}
            transcriptId={selectedTranscript.id}
            transcriptName={selectedTranscript.custom_name || selectedTranscript.filename}
          />

          <div className="glass-panel p-4 sm:p-6 mb-8">
            <h3 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">{t('sessionInfo', lang)}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">{t('userLabel', lang)}:</span>
                <span className="text-white">{selectedTranscript.username}</span>
              </div>
              <div className="flex items-center gap-2 sm:justify-end sm:text-right">
                <span className="text-slate-500">{t('statusLabel', lang)}:</span>
                <span className="text-psy-light font-medium">{t('statusCompleted', lang)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500">{t('dateLabel', lang)}:</span>
                <span className="text-white">{new Date(selectedTranscript.created_at).toLocaleString('sr-SP', { timeZone: 'Europe/Belgrade' })}</span>
              </div>
              <div className="flex items-center gap-2 sm:justify-end sm:text-right">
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
              <div className="flex items-center gap-2 sm:justify-end sm:text-right">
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
              <div className="sm:col-span-2 mt-2 pt-4 border-t border-white/5">
                <div className="text-slate-500 mb-2">{t('labels', lang)}:</div>
                <LabelMenu
                  key={selectedTranscript.id}
                  assigned={selectedTranscript.labels || []}
                  allLabels={labels}
                  lang={lang}
                  onAdd={(label) => addLabelToTranscript(selectedTranscript.id, label)}
                  onRemove={(labelId) => removeLabelFromTranscript(selectedTranscript.id, labelId)}
                  onCreate={(name, color) => createLabelForTranscript(selectedTranscript.id, name, color)}
                  onDelete={deleteLabel}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {viewMode === 'home' && (
        <>
          <div className="glass-panel p-4 sm:p-6 mb-4">
            <form onSubmit={handleUpload} className="space-y-3">
              <div className="flex items-center gap-3">
                <label className="flex-1 block text-sm font-medium text-slate-300">
                  {t('selectAudio', lang)}
                </label>
                <span className="text-xs text-slate-500">{t('supportedFormats', lang)}</span>
              </div>
              <div className="flex items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="block w-full min-w-0 text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-psy-blue file:text-white hover:file:bg-psy-blue cursor-pointer"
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

              <label className="flex items-center gap-2 shrink-0 max-w-[9rem] sm:max-w-none cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={withSummary}
                  onChange={(e) => setWithSummary(e.target.checked)}
                  disabled={uploading || processing}
                  className="w-5 h-5 shrink-0 accent-psy-blue"
                />
                <span className="text-xs sm:text-sm leading-tight text-slate-300">{t('generateSummaryOption', lang)}</span>
              </label>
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
                        <span className="text-xs text-slate-400 font-medium">{t(withSummary ? 'transcribingLabel' : 'transcribingOnlyLabel', lang)}</span>
                        <span className="text-xs font-bold text-psy-light">{processProgress}%</span>
                      </div>
                      <div className="w-full bg-dark-800 rounded-full h-2">
                        <div
                          className="bg-psy-blue h-2 rounded-full transition-all duration-500 animate-pulse"
                          style={{ width: `${processProgress}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-500">{t('processingHint', lang)}</p>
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

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
                  {error}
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
            labels={labels}
            onAddLabel={addLabelToTranscript}
            onRemoveLabel={removeLabelFromTranscript}
            onCreateLabel={createLabelForTranscript}
            onDeleteLabel={deleteLabel}
            selectedLabel={selectedLabel}
            setSelectedLabel={setSelectedLabel}
          />

          <NotesSection
            labels={labels}
            onCreateLabel={createLabel}
            onDeleteLabel={deleteLabel}
            user={user}
            backendUrl={backendUrl}
            lang={lang}
            transcriptId={null}
            transcriptName={null}
          />
        </>
      )}
    </div>
  )
}
