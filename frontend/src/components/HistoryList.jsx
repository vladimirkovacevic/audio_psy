import { useState } from 'react'
import { t } from '../i18n'
import LabelBadge from './LabelBadge'

// Label colors are hex strings (e.g. "#287BCB"). Tailwind can't generate classes for
// values only known at runtime, so apply them inline with hex alpha suffixes.
const labelStyle = (color) => ({
  backgroundColor: color + '15',
  borderColor: color + '40',
  color,
})

export default function HistoryList({ transcripts, onSelect, onRename, onDelete, searchQuery, setSearchQuery, lang, backendUrl, labels, setLabels, selectedLabel, setSelectedLabel }) {
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [addingLabelToTranscript, setAddingLabelToTranscript] = useState(null)

  const handleRename = async (id, name) => {
    try {
      await onRename(id, name)
      setEditingId(null)
    } catch (e) {
      alert(t('failedToRename', lang))
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm(t('confirmDelete', lang))) {
      try {
        await onDelete(id)
      } catch (e) {
        alert(t('failedToDelete', lang))
      }
    }
  }

  const handleFilterByLabel = (label) => {
    if (selectedLabel?.id === label.id) {
      setSelectedLabel(null)
    } else {
      setSelectedLabel(label)
    }
  }

  const handleAddLabelToTranscript = async (transcriptId, labelId) => {
    try {
      const response = await fetch(`${backendUrl}/api/labels/${labelId}/transcripts/${transcriptId}`, {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        setTranscripts(prev => prev.map(t => {
          if (t.id === transcriptId) {
            return { ...t, labels: [...(t.labels || []), labels.find(l => l.id === labelId)] }
          }
          return t
        }))
        setAddingLabelToTranscript(null)
      }
    } catch (e) {
      console.error('Failed to add label to transcript', e)
    }
  }

  const handleRemoveLabelFromTranscript = async (transcriptId, labelId) => {
    try {
      await fetch(`${backendUrl}/api/labels/${labelId}/transcripts/${transcriptId}`, {
        method: 'DELETE',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      setTranscripts(prev => prev.map(t => {
        if (t.id === transcriptId) {
          return { ...t, labels: (t.labels || []).filter(l => l.id !== labelId) }
        }
        return t
      }))
    } catch (e) {
      console.error('Failed to remove label from transcript', e)
    }
  }

  const filteredTranscripts = transcripts.filter(t => {
    if (selectedLabel && !t.labels?.some(l => l.id === selectedLabel.id)) {
      return false
    }
    return true
  })

  return (
    <div className="glass-panel p-4 sm:p-6 mb-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-light">📚</span>
          <h3 className="font-semibold text-white">{t('previousTranscripts', lang)}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedLabel(null)}
            className={!selectedLabel ? 'text-xs font-semibold px-3 py-2 rounded-lg transition-colors bg-psy-blue/20 text-psy-light border-psy-blue/20' : 'text-xs font-semibold px-3 py-2 rounded-lg transition-colors bg-dark-900 border-white/10 text-slate-300 hover:border-white/30'}
          >
            {t('filterByLabel', lang)}
          </button>
          {labels.map((label) => (
            <button
              key={label.id}
              onClick={() => handleFilterByLabel(label)}
              className={selectedLabel?.id === label.id ? 'px-2 py-1 rounded-full text-xs font-medium border transition-all bg-white/20 border-white text-white' : 'px-2 py-1 rounded-full text-xs font-medium border transition-all hover:brightness-125'}
              style={selectedLabel?.id === label.id ? undefined : labelStyle(label.color)}
            >
              {label.name}
            </button>
          ))}
          <div className="relative w-full lg:w-auto">
            <input
              type="text"
              className="input-field pr-10"
              placeholder={t('searchTranscripts', lang)}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-500">🔍</span>
          </div>
        </div>
      </div>

      {filteredTranscripts.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          {selectedLabel ? `No transcripts with label "${selectedLabel.name}"` : t('noTranscripts', lang)}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTranscripts.map((tItem) => {
            const isEditing = editingId === tItem.id
            const date = new Date(tItem.created_at).toLocaleString('sr-SP', {
              timeZone: 'Europe/Belgrade',
              day: 'numeric', month: 'short', year: 'numeric',
              hour: '2-digit', minute: '2-digit'
            })
            const showLabelDropdown = addingLabelToTranscript === tItem.id

            return (
              <div key={tItem.id} className="bg-dark-900 border border-white/5 rounded-xl p-4 flex items-center justify-between group hover:border-white/10 transition-colors cursor-pointer" onClick={() => !isEditing && onSelect(tItem)}>
                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <input
                      type="text"
                      className="input-field text-sm text-white"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={() => handleRename(tItem.id, editName)}
                      onKeyPress={(e) => e.key === 'Enter' && handleRename(tItem.id, editName)}
                      autoFocus
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-white truncate">{tItem.custom_name || tItem.filename}</span>
                        {tItem.file_size && (
                          <span className="text-xs text-slate-500">
                            {`${(tItem.file_size / 1024 / 1024).toFixed(1)} MB`}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {tItem.labels?.map((label) => (
                          <LabelBadge key={label.id} label={label} />
                        ))}
                        {showLabelDropdown && (
                          <div className="flex items-center gap-1">
                            <label className="text-xs text-slate-500 cursor-pointer flex items-center gap-1">
                              <span>+</span>
                            </label>
                            <div className="flex gap-1">
                              {labels.filter(l => !tItem.labels?.some(tl => tl.id === l.id)).map((label) => (
                                <button
                                  key={label.id}
                                  onClick={(e) => { e.stopPropagation(); handleAddLabelToTranscript(tItem.id, label.id) }}
                                  className={`px-2 py-1 rounded text-xs font-medium border transition-all ${newLabelIds.includes(label.id) ? 'bg-white/20 border-white text-white' : 'hover:brightness-125'}`}
                                  style={{ backgroundColor: newLabelIds.includes(label.id) ? undefined : label.color + '15', borderColor: newLabelIds.includes(label.id) ? undefined : label.color + '40', color: newLabelIds.includes(label.id) ? 'white' : label.color }}
                                >
                                  {label.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{date}</div>
                      {tItem.preview && (
                        <div className="text-xs text-slate-600 mt-1 line-clamp-2">{tItem.preview}</div>
                      )}
                    </>
                  )}
                </div>
                <div className="flex items-center gap-3 ml-2 sm:ml-4">
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingId(tItem.id); setEditName(tItem.custom_name || tItem.filename) }}
                    className="text-slate-400 hover:text-psy-light"
                    title="Rename"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(tItem.id) }}
                    className="text-slate-400 hover:text-red-400"
                    title="Delete"
                  >
                    🗑️
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setAddingLabelToTranscript(showLabelDropdown ? null : tItem.id) }}
                    className="text-slate-400 hover:text-psy-light"
                    title="Add label"
                  >
                    🏷️
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
