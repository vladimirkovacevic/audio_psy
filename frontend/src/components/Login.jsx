import { useState } from 'react'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Simple client-side validation + auth
    // The real auth happens on the backend via Basic Auth
    if (username === 'kat' && password === 'Individuacij4') {
      setTimeout(() => {
        setLoading(false)
        onLogin(username)
      }, 800)
    } else {
      setLoading(false)
      setError('Invalid username or password')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950 p-4">
      <div className="glass-panel p-8 md:p-12 max-w-md w-full mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-psy-600 rounded-2xl mb-4 shadow-lg shadow-psy-500/30">
            <span className="text-white font-bold text-xl">🎧</span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Audio Psy</h1>
          <p className="text-slate-400 mt-2">Secure transcription & psychotherapist summary</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Username</label>
            <input
              type="text"
              className="input-field"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
            <input
              type="password"
              className="input-field"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-slate-500">
          Demo credentials: kat / Individuacij4
        </p>
      </div>
    </div>
  )
}
