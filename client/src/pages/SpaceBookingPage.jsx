import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const SPACES = [
  'Study Room A (4 seats)',
  'Study Room B (4 seats)',
  'Group Meeting Room (10 seats)',
  'Quiet Reading Zone',
  'Computer Lab',
];
const OPEN = '08:00';
const CLOSE = '20:00';
const MAX_MINUTES = 4 * 60;

const EMPTY = { space: '', date: '', startTime: '', endTime: '' };

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

// Local (not UTC) YYYY-MM-DD, so "today" is correct in every timezone
function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function validate({ space, date, startTime, endTime }, existing) {
  const errors = {};
  if (!space) errors.space = 'Choose a space.';
  if (!date) errors.date = 'Pick a date.';
  else if (date < todayLocal()) errors.date = 'The date cannot be in the past.';

  if (!startTime) errors.startTime = 'Choose a start time.';
  else if (startTime < OPEN) errors.startTime = `We open at ${OPEN}.`;

  if (!endTime) errors.endTime = 'Choose an end time.';
  else if (endTime > CLOSE) errors.endTime = `We close at ${CLOSE}.`;
  else if (startTime && endTime <= startTime) errors.endTime = 'End time must be after the start time.';
  else if (startTime && toMinutes(endTime) - toMinutes(startTime) > MAX_MINUTES) {
    errors.endTime = 'Bookings are limited to 4 hours.';
  }

  if (Object.keys(errors).length === 0) {
    const clash = existing.some(
      (b) => b.space === space && b.date === date && startTime < b.endTime && endTime > b.startTime,
    );
    if (clash) errors.space = 'You already have this space booked at an overlapping time.';
  }
  return errors;
}

function loadBookings(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SpaceBookingPage() {
  const { user } = useAuth();
  const storageKey = `bookings:user:${user.id}`;

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [confirmation, setConfirmation] = useState(null);
  const [bookings, setBookings] = useState(() => loadBookings(storageKey));

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(bookings));
  }, [bookings, storageKey]);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setConfirmation(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(form, bookings);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const booking = { id: Date.now().toString(36), ...form };
    setBookings((list) =>
      [...list, booking].sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)),
    );
    setConfirmation(booking);
    setForm(EMPTY);
  };

  const cancel = (id) => setBookings((list) => list.filter((b) => b.id !== id));

  return (
    <section>
      <h1>Book a study space</h1>
      <p className="hint">
        Open {OPEN}–{CLOSE}, up to 4 hours per booking.
      </p>

      <div className="booking-layout">
        <form className="form-card flat" onSubmit={handleSubmit} noValidate>
          <label>
            Space
            <select name="space" value={form.space} onChange={handleChange} aria-invalid={Boolean(errors.space)}>
              <option value="">Select a space…</option>
              {SPACES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {errors.space && <span className="field-error">{errors.space}</span>}
          </label>

          <label>
            Date
            <input type="date" name="date" value={form.date} min={todayLocal()} onChange={handleChange} aria-invalid={Boolean(errors.date)} />
            {errors.date && <span className="field-error">{errors.date}</span>}
          </label>

          <div className="row">
            <label>
              Start time
              <input type="time" name="startTime" value={form.startTime} min={OPEN} max={CLOSE} step="900" onChange={handleChange} aria-invalid={Boolean(errors.startTime)} />
              {errors.startTime && <span className="field-error">{errors.startTime}</span>}
            </label>
            <label>
              End time
              <input type="time" name="endTime" value={form.endTime} min={OPEN} max={CLOSE} step="900" onChange={handleChange} aria-invalid={Boolean(errors.endTime)} />
              {errors.endTime && <span className="field-error">{errors.endTime}</span>}
            </label>
          </div>

          <button type="submit" className="btn-solid wide">
            Book space
          </button>

          {confirmation && (
            <p className="form-success" role="status">
              Booked {confirmation.space} on {confirmation.date}, {confirmation.startTime}–{confirmation.endTime}.
            </p>
          )}
        </form>

        <div>
          <h2>My bookings</h2>
          <p className="hint">Saved on this device until the booking API is connected.</p>
          {bookings.length === 0 ? (
            <p className="hint">No bookings yet.</p>
          ) : (
            <ul className="list">
              {bookings.map((b) => (
                <li key={b.id} className="list-item">
                  <div>
                    <strong>{b.space}</strong>
                    <p className="author">
                      {b.date} · {b.startTime}–{b.endTime}
                    </p>
                  </div>
                  <button type="button" className="btn-outline danger" onClick={() => cancel(b.id)}>
                    Cancel
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}