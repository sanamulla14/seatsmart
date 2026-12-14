import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, formatDate, isValidEmail } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'
import SeatGrid from '../components/SeatGrid.jsx'

export default function EventDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [event, setEvent] = useState(null)
  const [regs, setRegs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)
  const [form, setForm] = useState({ name: user.name, email: user.email })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [ev, list] = await Promise.all([api(`/events/${id}`), api(`/events/${id}/registrations`)])
      setEvent(ev)
      setRegs(list)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return <p className="muted">Loading event…</p>
  if (error && !event) {
    return (
      <div className="empty">
        <p className="notice error" role="alert">{error}</p>
        <Link to="/events" className="btn">Back to events</Link>
      </div>
    )
  }

  const confirmed = regs.filter((r) => r.status === 'confirmed')
  const waitlist = regs.filter((r) => r.status === 'waitlisted')
  const full = event.confirmedCount >= event.capacity
  const isOwner = event.createdBy === user.id
  const canCancel = (r) => isOwner || r.email === user.email

  const register = async (e) => {
    e.preventDefault()
    setNotice(null)
    if (!form.name.trim()) return setNotice({ error: true, text: 'Enter a name.' })
    if (!isValidEmail(form.email.trim())) return setNotice({ error: true, text: 'Enter a valid email address.' })

    setBusy(true)
    try {
      const reg = await api(`/events/${id}/registrations`, { method: 'POST', body: form })
      setNotice({
        text: reg.status === 'confirmed'
          ? `${reg.name} is confirmed.`
          : `${reg.name} is on the waitlist at position ${waitlist.length + 1}.`,
      })
      await load()
    } catch (err) {
      setNotice({ error: true, text: err.message })
    } finally {
      setBusy(false)
    }
  }

  const cancel = async (reg) => {
    if (!window.confirm(`Cancel the registration for ${reg.name}?`)) return
    setNotice(null)
    try {
      const result = await api(`/events/${id}/registrations/${reg._id}`, { method: 'DELETE' })
      setNotice({
        text: result.promoted
          ? `Cancelled. ${result.promoted.name} moved from the waitlist to confirmed.`
          : 'Cancelled.',
      })
      await load()
    } catch (err) {
      setNotice({ error: true, text: err.message })
    }
  }

  const row = (r, position) => (
    <li key={r._id}>
      {position && <span className="pos">{position}</span>}
      <span className="who">
        <strong>{r.name}</strong>
        <span className="muted">{r.email}</span>
      </span>
      {canCancel(r) && <button className="btn danger small" onClick={() => cancel(r)}>Cancel</button>}
    </li>
  )

  return (
    <>
      <Link to="/events" className="back">Back to events</Link>
      <div className="detail-head">
        <div>
          <h1>{event.title}</h1>
          <p className="muted">{formatDate(event.date)} · {event.confirmedCount} of {event.capacity} seats taken</p>
          {isOwner && <span className="badge organiser">You’re the organiser</span>}
        </div>
        <span className={`badge ${full ? 'full' : 'open'}`}>{full ? 'Full' : `${event.capacity - event.confirmedCount} seats left`}</span>
      </div>

      <section className="panel">
        <SeatGrid capacity={event.capacity} confirmed={event.confirmedCount} waitlisted={waitlist.length} />
        <p className="legend">
          <span><i className="seat taken" /> Confirmed</span>
          <span><i className="seat" /> Free</span>
          <span><i className="seat wait" /> Waitlisted</span>
        </p>
      </section>

      {notice && <p className={`notice ${notice.error ? 'error' : 'ok'}`} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}

      <div className="detail-cols">
        <section className="panel">
          <h2>Register</h2>
          {isOwner && (
            <p className="notice info">You created this event. Reserve a seat below if you plan to attend.</p>
          )}
          <p className="muted">{full ? 'This event is full. New sign-ups join the waitlist.' : 'Reserve a seat.'}</p>
          <form onSubmit={register} noValidate>
            <label>Name
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label>Email
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <button className="btn" disabled={busy}>{full ? 'Join waitlist' : 'Reserve seat'}</button>
          </form>
        </section>

        <div className="lists">
          <section className="panel">
            <h2>Confirmed <span className="count">{confirmed.length}</span></h2>
            {confirmed.length ? <ul className="people">{confirmed.map((r) => row(r))}</ul> : <p className="muted">Nobody yet.</p>}
          </section>
          <section className="panel">
            <h2>Waitlist <span className="count wait">{waitlist.length}</span></h2>
            {waitlist.length
              ? <ul className="people">{waitlist.map((r, i) => row(r, i + 1))}</ul>
              : <p className="muted">No one is waiting.</p>}
          </section>
        </div>
      </div>
    </>
  )
}