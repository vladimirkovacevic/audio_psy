import { useState } from 'react'
import { t } from '../i18n'
import LanguageSelector from './LanguageSelector'

export default function Login({ onLogin, lang, onChangeLang }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (username === 'kat' && password === 'Individuacij4') {
      setTimeout(() => {
        setLoading(false)
        onLogin(username)
      }, 800)
    } else {
      setLoading(false)
      setError(t('invalidCredentials', lang))
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950 p-4">
      <div className="glass-panel p-8 md:p-12 max-w-md w-full mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center justify-center w-10 h-10 bg-psy-blue rounded-2xl mb-0 shadow-lg shadow-psy-blue/30">
              <span className="text-white font-bold text-lg">🎧</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Audio Psy</h1>
          </div>
          <LanguageSelector lang={lang} onChange={onChangeLang} />
        </div>
        <p className="text-slate-400 text-sm mb-6">{t('appTagline', lang)}</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">{t('username', lang)}</label>
            <input
              type="text"
              className="input-field"
              placeholder={t('username', lang)}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">{t('password', lang)}</label>
            <input
              type="password"
              className="input-field"
              placeholder={t('password', lang)}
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
            {loading ? t('signIn', lang) + '...' : t('signIn', lang)}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-slate-500">
          {t('demoCredentials', lang)}
        </p>
      </div>
    </div>
  )
}
