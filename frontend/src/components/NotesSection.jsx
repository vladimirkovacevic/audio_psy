import { useState, useEffect } from 'react'
import { t } from '../i18n'
import { authHeaders } from '../auth'
import LabelBadge from './LabelBadge'

export default function NotesSection({ user, backendUrl, lang, transcriptId, transcriptName }) {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editContent, setEditContent] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [newLabelIds, setNewLabelIds] = useState([])
  const [error, setError] = useState('')
  const [labels, setLabels] = useState([])
  const [noteLabelDropdown, setNoteLabelDropdown] = useState(null)

  const fetchNotes = () => {
    setLoading(true)
    const url = transcriptId
      ? `${backendUrl}/api/transcripts/${transcriptId}/notes`
      : `${backendUrl}/api/notes`
    fetch(url, {
      headers: {
        ...authHeaders(),
      },
    })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json()
          setNotes(data)
        } else {
          setError(t('failedToLoad', lang))
        }
      })
      .catch((e) => setError(`Failed to load notes: ${e.message}`))
      .finally(() => setLoading(false))
  }

  const fetchLabels = () => {
    fetch(`${backendUrl}/api/labels`, {
      headers: {
        ...authHeaders(),
      },
    })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json()
          setLabels(data)
        }
      })
      .catch(() => {})
  }

  useEffect(() => {
    fetchNotes()
    fetchLabels()
  }, [backendUrl, transcriptId])

  const handleSaveNote = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const url = transcriptId
        ? `${backendUrl}/api/transcripts/${transcriptId}/notes`
        : `${backendUrl}/api/notes`
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: newTitle, content: newContent }),
      })
      const responseText = await response.text()
      if (response.ok) {
        const data = JSON.parse(responseText)
        // Auto-add transcript name as label when creating note within a transcript context
        if (transcriptId && transcriptName) {
          const transcriptLabel = labels.find(l => l.name === transcriptName)
          if (transcriptLabel) {
            await fetch(`${backendUrl}/api/labels/${transcriptLabel.id}/notes/${data.id}`, {
              method: 'POST',
              headers: {
                ...authHeaders(),
              },
            })
            setNotes([{ ...data, labels: [transcriptLabel] }, ...notes])
          } else {
            setNotes([data, ...notes])
          }
        } else {
          if (newLabelIds.length > 0) {
            for (const labelId of newLabelIds) {
              await fetch(`${backendUrl}/api/labels/${labelId}/notes/${data.id}`, {
                method: 'POST',
                headers: {
                  ...authHeaders(),
                },
              })
            }
          }
          setNotes([data, ...notes])
        }
        setNewTitle('')
        setNewContent('')
        setNewLabelIds([])
      } else {
        setError(`${t('failedToCreateNote', lang)} (${response.status}): ${responseText}`)
      }
    } catch (e) {
      setError(`${t('failedToCreateNote', lang)}: ${e.message}`)
    }
  }

  const handleUpdateNote = async (id) => {
    try {
      const response = await fetch(`${backendUrl}/api/notes/${id}`, {
        method: 'PUT',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: editTitle, content: editContent }),
      })
      if (response.ok) {
        const data = await response.json()
        setNotes(notes.map(n => n.id === id ? data : n))
        setEditingId(null)
      } else {
        setError(t('failedToUpdateNote', lang))
      }
    } catch (e) {
      setError(t('failedToUpdateNote', lang))
    }
  }

  const handleDeleteNote = async (id) => {
    if (!window.confirm(t('confirmDeleteNote', lang))) return
    try {
      const url = transcriptId
        ? `${backendUrl}/api/transcripts/${transcriptId}/notes/${id}`
        : `${backendUrl}/api/notes/${id}`
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          ...authHeaders(),
        },
      })
      if (response.ok) {
        setNotes(notes.filter(n => n.id !== id))
      } else {
        setError(t('failedToDeleteNote', lang))
      }
    } catch (e) {
      setError(t('failedToDeleteNote', lang))
    }
  }

  const toggleLabel = (labelId) => {
    setNewLabelIds(prev => prev.includes(labelId) ? prev.filter(id => id !== labelId) : [...prev, labelId])
  }

  const handleToggleLabelOnNote = async (noteId, labelId) => {
    const note = notes.find(n => n.id === noteId)
    const hasLabel = note.labels?.some(l => l.id === labelId)
    
    try {
      if (hasLabel) {
        await fetch(`${backendUrl}/api/labels/${labelId}/notes/${noteId}`, {
          method: 'DELETE',
          headers: {
            ...authHeaders(),
          },
        })
        setNotes(notes.map(n => n.id === noteId ? { ...n, labels: n.labels.filter(l => l.id !== labelId) } : n))
      } else {
        await fetch(`${backendUrl}/api/labels/${labelId}/notes/${noteId}`, {
          method: 'POST',
          headers: {
            ...authHeaders(),
          },
        })
        const label = labels.find(l => l.id === labelId)
        setNotes(notes.map(n => n.id === noteId ? { ...n, labels: [...(n.labels || []), label] } : n))
      }
    } catch (e) {
      console.error('Failed to toggle label on note', e)
    }
  }

  const handleToggleLabelDropdown = (noteId) => {
    setNoteLabelDropdown(noteLabelDropdown === noteId ? null : noteId)
  }

  return (
    <div className="glass-panel p-6 mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-light">📝</span>
          <h3 className="font-semibold text-white">{t('personalNotes', lang)}</h3>
        </div>
        <button
          onClick={() => fetchLabels()}
          className="text-xs font-medium text-psy-blue hover:text-psy-light bg-psy-blue/10 px-2 py-1 rounded border border-psy-blue/20"
        >
          ↻
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm mb-4">
          {error}
        </div>
      )}

      {/* Notes list */}
      {notes.length === 0 ? (
        <div className="text-center py-6 text-slate-500">
          {t('noNotes', lang)}
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => {
            const isEditing = editingId === note.id
            return (
              <div key={note.id} className="bg-dark-900 border border-white/5 rounded-xl p-4">
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      className="input-field text-sm"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                    <textarea
                      className="input-field text-sm min-h-[100px]"
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleUpdateNote(note.id)}
                        className="btn-primary w-auto px-6 flex-1"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="text-slate-400 hover:text-white px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/20"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium text-white">{note.title}</span>
                        <span className="text-xs text-slate-500">
                          {new Date(note.updated_at).toLocaleString('sr-SP', { timeZone: 'Europe/Belgrade', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {note.labels && note.labels.length > 0 && (
                          <span className="ml-2">
                            {note.labels.map((label) => (
                              <LabelBadge key={label.id} label={label} onClick={(e) => {
                                e.stopPropagation()
                                handleToggleLabelOnNote(note.id, label.id)
                              }} />
                            ))}
                          </span>
                        )}
                        {note.transcript_id && (
                          <span className="ml-2 text-xs text-psy-light bg-psy-blue/10 border border-psy-blue/20 px-2 py-0.5 rounded">
                            {t('linkedToTranscript', lang)}
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-slate-300 whitespace-pre-wrap">{note.content}</div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => {
                          setEditingId(note.id)
                          setEditTitle(note.title)
                          setEditContent(note.content)
                        }}
                        className="text-slate-400 hover:text-psy-light"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="text-slate-400 hover:text-red-400"
                        title="Delete"
                      >
                        🗑️
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setNoteLabelDropdown(note.id)
                        }}
                        className="text-slate-400 hover:text-psy-light"
                        title="Add label"
                      >
                        🏷️
                      </button>
                      {showLabelDropdown === note.id && (
                        <div className="absolute mt-2 right-0 w-48 bg-dark-900 border border-white/5 rounded-lg p-2 shadow-lg z-50">
                          {labels.filter(l => !note.labels?.some(nl => nl.id === l.id)).map((label) => (
                            <button
                              key={label.id}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleLabelOnNote(note.id, label.id)
                                setNoteLabelDropdown(null)
                              }}
                              className="flex items-center gap-2 px-2 py-1 rounded text-sm hover:bg-white/10"
                            >
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: label.color }}></div>
                              {label.name}
                            </button>
                          ))}
                          {labels.filter(l => note.labels?.some(nl => nl.id === l.id)).map((label) => (
                            <button
                              key={label.id}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleLabelOnNote(note.id, label.id)
                                setNoteLabelDropdown(null)
                              }}
                              className="flex items-center gap-2 px-2 py-1 rounded text-xs hover:bg-white/10"
                            >
                              <span className="text-xs font-bold text-red-400">✕</span>
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: label.color }}></div>
                              {label.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* New note form */}
      <div className="mt-6 pt-6 border-t border-white/5">
        <h4 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">{t('newNote', lang)}</h4>
        <form onSubmit={handleSaveNote} className="space-y-3">
          <input
            type="text"
            placeholder={t('noteTitle', lang)}
            className="input-field text-sm"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <textarea
            placeholder={t('writeNotes', lang)}
            className="input-field text-sm min-h-[80px]"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <div className="flex items-center gap-3">
            <label className="text-xs text-slate-400 cursor-pointer flex items-center gap-1">
              <input
                type="checkbox"
                checked={newLabelIds.length > 0}
                className="rounded bg-dark-900 border-white/20 text-psy-blue focus:ring-psy-blue"
                onChange={(e) => setNewLabelIds(e.target.checked ? labels.map(l => l.id) : [])}
              />
              {t('labels', lang)}
            </label>
            {labels.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {labels.map((label) => (
                  <button
                    key={label.id}
                    onClick={() => toggleLabel(label.id)}
                    className={`px-2 py-1 rounded text-xs font-medium border transition-all ${
                      newLabelIds.includes(label.id)
                        ? 'bg-white/20 border-white text-white'
                        : 'hover:brightness-125'
                    }`}
                    style={newLabelIds.includes(label.id) ? undefined : {
                      backgroundColor: label.color + '15',
                      borderColor: label.color + '40',
                      color: label.color,
                    }}
                  >
                    {label.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button type="submit" className="btn-primary w-auto px-6">
            {t('saveNote', lang)}
          </button>
        </form>
      </div>
    </div>
  )
}
