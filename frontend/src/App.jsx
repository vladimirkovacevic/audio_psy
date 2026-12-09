import { useState } from 'react'
import Login from './components/Login'
import Upload from './components/Upload'

export default function App() {
  const [view, setView] = useState('login')
  const [user, setUser] = useState(null)

  const backendUrl = import.meta.env.VITE_BACKEND_URL || ''

  if (!backendUrl) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950 p-6">
        <div className="glass-panel p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-white mb-6">Audio Psy</h1>
          <p className="text-slate-400 mb-6">
            Configuration error: <code className="text-psy-400">VITE_BACKEND_URL</code> is not set.<br />
            Please add it in your Vercel project settings and redeploy.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950">
      {view === 'login' ? (
        <Login onLogin={(username) => { setUser(username); setView('app') }} />
      ) : (
        <Upload user={user} backendUrl={backendUrl} onLogout={() => { setUser(null); setView('login') }} />
      )}
    </div>
  )
}
