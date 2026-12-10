import { useState } from 'react'

export default function HistoryList({ transcripts, onSelect, onRename, onDelete, searchQuery, setSearchQuery }) {
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')

  const handleRename = async (id, name) => {
    try {
      await onRename(id, name)
      setEditingId(null)
    } catch (e) {
      alert('Failed to rename')
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Delete this transcript?')) {
      try {
        await onDelete(id)
      } catch (e) {
        alert('Failed to delete')
      }
    }
  }

  return (
    <div className="glass-panel p-6 mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-400">📚</span>
          <h3 className="font-semibold text-white">Previous transcripts</h3>
        </div>
        <div className="relative">
          <input
            type="text"
            className="input-field pr-10"
            placeholder="Search transcripts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-500">🔍</span>
        </div>
      </div>

      {transcripts.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          No transcripts yet. Upload your first audio file above.
        </div>
      ) : (
        <div className="space-y-3">
          {transcripts.map((t) => {
            const isEditing = editingId === t.id
            const date = new Date(t.created_at).toLocaleString('sr-SP', {
              timeZone: 'Europe/Belgrade',
              day: 'numeric', month: 'short', year: 'numeric',
              hour: '2-digit', minute: '2-digit'
            })
            return (
              <div key={t.id} className="bg-dark-900 border border-white/5 rounded-xl p-4 flex items-center justify-between group hover:border-white/10 transition-colors cursor-pointer"
                onClick={() => !isEditing && onSelect(t)}
              >
                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <input
                      type="text"
                      className="input-field text-sm text-white"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={() => handleRename(t.id, editName)}
                      onKeyPress={(e) => e.key === 'Enter' && handleRename(t.id, editName)}
                      autoFocus
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-white truncate">{t.custom_name || t.filename}</span>
                        {t.file_size && (
                          <span className="text-xs text-slate-500">
                            {`${(t.file_size / 1024 / 1024).toFixed(1)} MB`}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{date}</div>
                      {t.preview && (
                        <div className="text-xs text-slate-600 mt-1 line-clamp-2">{t.preview}</div>
                      )}
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingId(t.id); setEditName(t.custom_name || t.filename) }}
                    className="text-slate-400 hover:text-psy-400"
                    title="Rename"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(t.id) }}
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
