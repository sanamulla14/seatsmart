import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { isValidEmail } from '../api.js'

// Decorative auditorium: a fixed pattern of filled seats that fills in once on load.
const SEATS = Array.from({ length: 70 }, (_, i) => (i * 7 + Math.floor(i / 10) * 3) % 5 < 3)

export default function Login() {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/events" replace />

  const isRegister = mode === 'register'
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (isRegister && !form.name.trim()) return setError('Enter your name.')
    if (!isValidEmail(form.email.trim())) return setError('Enter a valid email address.')
    if (isRegister && form.password.length < 8) return setError('Use a password of at least 8 characters.')
    if (!form.password) return setError('Enter your password.')

    setBusy(true)
    try {
      if (isRegister) await register(form.name.trim(), form.email.trim(), form.password)
      else await login(form.email.trim(), form.password)
      navigate(location.state?.from?.pathname || '/events', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <section className="auth-art" aria-hidden="true">
        <div className="auth-seats">
          {SEATS.map((filled, i) => (
            <span
              key={i}
              className={`seat ${filled ? 'taken fill-in' : ''}`}
              style={{ animationDelay: `${(i % 10) * 70 + Math.floor(i / 10) * 90}ms` }}
            />
          ))}
        </div>
        <h2>Fill every seat. Keep the waitlist moving.</h2>
        <p>Create an event, take registrations, and the next person in line is confirmed the moment someone cancels.</p>
      </section>

      <section className="auth-panel">
        <span className="brand big">
          <span className="brand-mark" aria-hidden="true" />
          SeatSmart
        </span>
        <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
        <form onSubmit={submit} noValidate>
          {isRegister && (
            <label>Name
              <input value={form.name} onChange={update('name')} autoComplete="name" />
            </label>
          )}
          <label>Email
            <input type="email" value={form.email} onChange={update('email')} autoComplete="email" />
          </label>
          <label>Password
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </label>
          {error && <p className="notice error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="switch">
          {isRegister ? 'Already have an account?' : 'New to SeatSmart?'}{' '}
          <button className="link" onClick={() => { setMode(isRegister ? 'login' : 'register'); setError('') }}>
            {isRegister ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </section>
    </div>
  )
}
