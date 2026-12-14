import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import SeatGrid from '../components/SeatGrid.jsx'

export default function CreateEvent() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', date: '', capacity: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const today = new Date().toISOString().slice(0, 10)
  const capacity = Number(form.capacity)
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.title.trim()) return setError('Give the event a title.')
    if (!form.date) return setError('Choose a date.')
    if (!Number.isInteger(capacity) || capacity < 1) return setError('Capacity must be a whole number of 1 or more.')

    setBusy(true)
    try {
      const created = await api('/events', {
        method: 'POST',
        body: { title: form.title.trim(), date: form.date, capacity },
      })
      navigate(`/events/${created._id}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="narrow">
      <Link to="/events" className="back">Back to events</Link>
      <h1>Create event</h1>
      <div className="create-layout">
        <form onSubmit={submit} noValidate className="panel">
          <label>Title
            <input value={form.title} onChange={update('title')} maxLength={200} />
          </label>
          <label>Date
            <input type="date" min={today} value={form.date} onChange={update('date')} />
          </label>
          <label>Capacity
            <input type="number" min="1" step="1" value={form.capacity} onChange={update('capacity')} />
          </label>
          {error && <p className="notice error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create event'}</button>
        </form>

        <aside className="panel preview">
          <h3>{form.title.trim() || 'Your event'}</h3>
          <p className="muted">{capacity >= 1 ? `${capacity} seats` : 'Enter a capacity to see the seat map'}</p>
          {capacity >= 1 && <SeatGrid capacity={Math.floor(capacity)} confirmed={0} />}
        </aside>
      </div>
    </div>
  )
}
