import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, formatDate } from '../api.js'
import SeatGrid from '../components/SeatGrid.jsx'

const FILTERS = ['All', 'Open', 'Full']

export default function Events() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')

  useEffect(() => {
    api('/events')
      .then(setEvents)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const visible = events.filter((ev) => {
    const full = ev.confirmedCount >= ev.capacity
    if (filter === 'Open' && full) return false
    if (filter === 'Full' && !full) return false
    return ev.title.toLowerCase().includes(query.trim().toLowerCase())
  })

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Events</h1>
          <p className="muted">{events.length} {events.length === 1 ? 'event' : 'events'} · pick one to register or manage the waitlist</p>
        </div>
        <Link to="/events/new" className="btn">Create event</Link>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search events"
          aria-label="Search events"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="chips" role="group" aria-label="Filter events">
          {FILTERS.map((f) => (
            <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
      </div>

      {error && <p className="notice error" role="alert">{error}</p>}
      {loading && <p className="muted">Loading events…</p>}

      <div className="event-grid">
        {visible.map((ev) => {
          const date = new Date(ev.date)
          const full = ev.confirmedCount >= ev.capacity
          const left = ev.capacity - ev.confirmedCount
          return (
            <Link to={`/events/${ev._id}`} key={ev._id} className="ticket">
              <div className="ticket-date">
                <strong>{date.getDate()}</strong>
                <span>{date.toLocaleDateString(undefined, { month: 'short' })}</span>
              </div>
              <div className="ticket-body">
                <h3>{ev.title}</h3>
                <p className="muted">{formatDate(ev.date)}</p>
                <SeatGrid capacity={ev.capacity} confirmed={ev.confirmedCount} size="sm" />
                <p className={`ticket-status ${full ? 'full' : ''}`}>
                  {full ? 'Full. New sign-ups join the waitlist' : `${left} of ${ev.capacity} seats left`}
                </p>
              </div>
            </Link>
          )
        })}
      </div>

      {!loading && !error && visible.length === 0 && (
        <div className="empty">
          <p>{events.length === 0 ? 'No events yet.' : 'No events match your search.'}</p>
          {events.length === 0 && <Link to="/events/new" className="btn">Create the first event</Link>}
        </div>
      )}
    </>
  )
}
