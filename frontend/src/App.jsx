import { useState, useEffect } from 'react'
import Login from './components/Login'
import Upload from './components/Upload'
import Settings from './components/Settings'
import { getSavedUser, hasAuth, clearAuth, verifyAuth } from './auth'

export default function App() {
  const [view, setView] = useState('login')
  const [user, setUser] = useState(null)
  const [lang, setLang] = useState('sr')
  const [summarySettings, setSummarySettings] = useState(null)
  const [uploadKey, setUploadKey] = useState(0)
  const [initialized, setInitialized] = useState(false)

  // Check for saved login, language, and settings on app load
  useEffect(() => {
    try {
      const savedUser = getSavedUser()
      const savedLang = localStorage.getItem('audio_psy_lang')
      const savedSettings = localStorage.getItem('audio_psy_settings')
      if (savedUser && hasAuth()) {
        setUser(savedUser)
        setView('app')
      } else {
        // Older sessions stored only the username; require a fresh login.
        clearAuth()
      }
      if (savedLang) {
        setLang(savedLang)
      }
      if (savedSettings) {
        try {
          setSummarySettings(JSON.parse(savedSettings))
        } catch (e) {
          console.error('Failed to parse saved settings:', e)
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
    } catch (e) {
      console.error('Failed to initialize app:', e)
    }
    setInitialized(true)
  }, [])

  const backendUrl = import.meta.env.VITE_BACKEND_URL || ''

  const logout = () => {
    clearAuth()
    setUser(null)
    setView('login')
  }

  // If stored credentials are no longer accepted (e.g. password changed), log out.
  useEffect(() => {
    if (!initialized || view === 'login' || !backendUrl) return
    verifyAuth(backendUrl).then((ok) => { if (!ok) logout() })
  }, [initialized, backendUrl])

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
          backendUrl={backendUrl}
          onLogin={(username) => {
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
          backendUrl={backendUrl}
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
          onLogout={logout}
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
