import { useState, useEffect } from 'react'
import Login from './components/Login'
import Upload from './components/Upload'
import Settings from './components/Settings'

export default function App() {
  const [view, setView] = useState('login')
  const [user, setUser] = useState(null)
  const [lang, setLang] = useState('sr')
  const [summarySettings, setSummarySettings] = useState(null)
  const [uploadKey, setUploadKey] = useState(0)
  const [initialized, setInitialized] = useState(false)

  // Check for saved login, language, and settings on app load
  useEffect(() => {
    const savedUser = localStorage.getItem('audio_psy_user')
    const savedLang = localStorage.getItem('audio_psy_lang')
    const savedSettings = localStorage.getItem('audio_psy_settings')
    if (savedUser) {
      setUser(savedUser)
      setView('app')
    }
    if (savedLang) {
      setLang(savedLang)
    }
    if (savedSettings) {
      setSummarySettings(JSON.parse(savedSettings))
    } else {
      // Default: GIRP format
      setSummarySettings({
        format: 'girp',
        useCustom: false,
        sections: [
          { title: 'Goals', description: 'Client goals - short-term and long-term' },
          { title: 'Intervention', description: 'Therapeutic interventions used' },
          { title: 'Response', description: 'Client response to interventions' },
          { title: 'Plan', description: 'Plan for next steps and follow-up' },
        ],
        instructions: null,
      })
    }
    setInitialized(true)
  }, [])

  const backendUrl = import.meta.env.VITE_BACKEND_URL || ''

  if (!initialized) {
    return null
  }

  if (!backendUrl) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950 p-6">
        <div className="glass-panel p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-white mb-6">TherapyAI</h1>
          <p className="text-slate-400 mb-6">
            Configuration error: <code className="text-psy-light">VITE_BACKEND_URL</code> is not set.<br />
            Please add it in your Vercel project settings and redeploy.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950">
      {view === 'login' ? (
        <Login
          onLogin={(username) => {
            localStorage.setItem('audio_psy_user', username)
            setUser(username)
            setView('app')
          }}
          lang={lang}
          onChangeLang={(newLang) => {
            localStorage.setItem('audio_psy_lang', newLang)
            setLang(newLang)
          }}
        />
      ) : view === 'settings' ? (
        <Settings
          lang={lang}
          summarySettings={summarySettings}
          onSave={(settings) => setSummarySettings(settings)}
          onBack={() => {
            setUploadKey(k => k + 1)
            setView('app')
          }}
        />
      ) : (
        <Upload
          key={uploadKey}
          user={user}
          backendUrl={backendUrl}
          onLogout={() => {
            localStorage.removeItem('audio_psy_user')
            setUser(null)
            setView('login')
          }}
          lang={lang}
          onChangeLang={(newLang) => {
            localStorage.setItem('audio_psy_lang', newLang)
            setLang(newLang)
          }}
          summarySettings={summarySettings}
          onSettings={() => setView('settings')}
        />
      )}
    </div>
  )
}
