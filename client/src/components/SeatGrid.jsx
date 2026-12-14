// Draws an event as a block of seats: filled = confirmed, outlined = still free.
const MAX_SEATS = 96

export default function SeatGrid({ capacity, confirmed, waitlisted = 0, size = 'md' }) {
  const label = `${confirmed} of ${capacity} seats taken` + (waitlisted ? `, ${waitlisted} waitlisted` : '')

  if (capacity > MAX_SEATS) {
    const pct = Math.min(100, Math.round((confirmed / capacity) * 100))
    return (
      <div className="seatbar" role="img" aria-label={label}>
        <div className="seatbar-fill" style={{ width: `${pct}%` }} />
      </div>
    )
  }

  return (
    <div role="img" aria-label={label}>
      <div className={`seatgrid ${size}`}>
        {Array.from({ length: capacity }, (_, i) => (
          <span key={i} className={`seat ${i < confirmed ? 'taken' : ''}`} />
        ))}
      </div>
      {waitlisted > 0 && (
        <div className={`seatgrid waitrow ${size}`}>
          {Array.from({ length: Math.min(waitlisted, 24) }, (_, i) => (
            <span key={i} className="seat wait" />
          ))}
        </div>
      )}
    </div>
  )
}
