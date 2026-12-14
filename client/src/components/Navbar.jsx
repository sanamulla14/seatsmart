import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Navbar() {
  const { user, logout } = useAuth()

  return (
    <header className="nav">
      <Link to="/events" className="brand">
        <span className="brand-mark" aria-hidden="true" />
        SeatSmart
      </Link>
      <nav className="nav-links">
        <NavLink to="/events" end>Events</NavLink>
        <NavLink to="/events/new" className="btn small">Create event</NavLink>
      </nav>
      <div className="nav-user">
        <span>{user.name}</span>
        <button className="btn ghost small" onClick={logout}>Log out</button>
      </div>
    </header>
  )
}
