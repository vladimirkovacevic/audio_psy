import { useState, useEffect } from 'react'

export default function NotesSection({ user, backendUrl }) {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editContent, setEditContent] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [error, setError] = useState('')

  const fetchNotes = () => {
    setLoading(true)
    fetch(`${backendUrl}/api/notes`, {
      headers: {
        Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
      },
    })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json()
          setNotes(data)
        } else {
          setError('Failed to load notes')
        }
      })
      .catch((e) => setError(`Failed to load notes: ${e.message}`))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchNotes()
  }, [backendUrl])

  const handleSaveNote = async (e) => {
    e.preventDefault()
    setError('')
    try {
      console.log('Creating note to:', `${backendUrl}/api/notes`, 'title:', newTitle)
      const response = await fetch(`${backendUrl}/api/notes`, {
        method: 'POST',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: newTitle, content: newContent }),
      })
      const responseText = await response.text()
      console.log('Create note response status:', response.status, 'body:', responseText)
      if (response.ok) {
        const data = JSON.parse(responseText)
        setNotes([data, ...notes])
        setNewTitle('')
        setNewContent('')
      } else {
        setError(`Failed to create note (${response.status}): ${responseText}`)
      }
    } catch (e) {
      setError(`Failed to create note: ${e.message}`)
    }
  }

  const handleUpdateNote = async (id) => {
    try {
      const response = await fetch(`${backendUrl}/api/notes/${id}`, {
        method: 'PUT',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: editTitle, content: editContent }),
      })
      if (response.ok) {
        const data = await response.json()
        setNotes(notes.map(n => n.id === id ? data : n))
        setEditingId(null)
      } else {
        setError('Failed to update note')
      }
    } catch (e) {
      setError('Failed to update note')
    }
  }

  const handleDeleteNote = async (id) => {
    if (!window.confirm('Delete this note?')) return
    try {
      const response = await fetch(`${backendUrl}/api/notes/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: 'Basic ' + btoa('kat' + ':' + 'Individuacij4'),
        },
      })
      if (response.ok) {
        setNotes(notes.filter(n => n.id !== id))
      } else {
        setError('Failed to delete note')
      }
    } catch (e) {
      setError('Failed to delete note')
    }
  }

  return (
    <div className="glass-panel p-6 mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-psy-400">📝</span>
          <h3 className="font-semibold text-white">Personal notes</h3>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm mb-4">
          {error}
        </div>
      )}

      {/* New note form */}
      <div className="bg-dark-900/50 border border-white/5 rounded-xl p-4 mb-6">
        <form onSubmit={handleSaveNote} className="space-y-3">
          <input
            type="text"
            placeholder="Note title"
            className="input-field text-sm"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <textarea
            placeholder="Write your personal notes here..."
            className="input-field text-sm min-h-[80px]"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <button type="submit" className="btn-primary w-auto px-6">
            Save note
          </button>
        </form>
      </div>

      {/* Notes list */}
      {notes.length === 0 ? (
        <div className="text-center py-6 text-slate-500">
          No personal notes yet. Create one above.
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
                        className="text-slate-400 hover:text-psy-400"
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
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
