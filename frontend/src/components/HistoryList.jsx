import { useState } from 'react'
import { t } from '../i18n'

export default function HistoryList({ transcripts, onSelect, onRename, onDelete, searchQuery, setSearchQuery, lang, backendUrl }) {
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')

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

  const handleExport = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/export`, {
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = response.headers.get('content-disposition')?.match(/filename="(.+)"/)?.[1] || 'export.zip'
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } else {
        alert(t('failedToLoad', lang))
      }
    } catch (e) {
      alert(t('failedToLoad', lang))
    }
  }

  return (
    <div className="glass-panel p-6 mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-light">📚</span>
          <h3 className="font-semibold text-white">{t('previousTranscripts', lang)}</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="bg-psy-blue hover:bg-psy-light text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors flex items-center gap-1"
            title="Export all"
          >
            📦
          </button>
          <div className="relative">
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

      {transcripts.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          {t('noTranscripts', lang)}
        </div>
      ) : (
        <div className="space-y-3">
          {transcripts.map((tItem) => {
            const isEditing = editingId === tItem.id
            const date = new Date(tItem.created_at).toLocaleString('sr-SP', {
              timeZone: 'Europe/Belgrade',
              day: 'numeric', month: 'short', year: 'numeric',
              hour: '2-digit', minute: '2-digit'
            })
            return (
              <div key={tItem.id} className="bg-dark-900 border border-white/5 rounded-xl p-4 flex items-center justify-between group hover:border-white/10 transition-colors cursor-pointer"
                onClick={() => !isEditing && onSelect(tItem)}
              >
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
                      <div className="text-xs text-slate-500">{date}</div>
                      {tItem.preview && (
                        <div className="text-xs text-slate-600 mt-1 line-clamp-2">{tItem.preview}</div>
                      )}
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 ml-4">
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
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
