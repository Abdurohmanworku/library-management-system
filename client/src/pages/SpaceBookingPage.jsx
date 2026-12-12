import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime, formatTime } from '../format.js';

const OPEN = '08:00';
const CLOSE = '20:00';
const MAX_MINUTES = 4 * 60;
const EMPTY = { space: '', date: '', startTime: '', endTime: '' };

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

// Local (not UTC) YYYY-MM-DD, so "today" is right in every timezone
function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function validate({ space, date, startTime, endTime }) {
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

  if (!errors.date && !errors.startTime && date && startTime && new Date(`${date}T${startTime}`) <= new Date()) {
    errors.startTime = 'The start time must be in the future.';
  }
  return errors;
}

export default function SpaceBookingPage() {
  const { token } = useAuth();

  const [spaces, setSpaces] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const loadBookings = useCallback(
    (signal) => apiRequest('GET', '/bookings/mine', { token, signal }).then(setBookings),
    [token],
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      apiRequest('GET', '/spaces', { signal: controller.signal }).then(setSpaces),
      loadBookings(controller.signal),
    ])
      .then(() => setLoading(false))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setLoadError(err.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [loadBookings]);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setConfirmation(null);
    setSubmitError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      // Local date + time -> ISO timestamp, so the server knows the exact moment
      const booking = await apiRequest('POST', '/bookings', {
        token,
        body: {
          spaceId: Number(form.space),
          startTime: new Date(`${form.date}T${form.startTime}`).toISOString(),
          endTime: new Date(`${form.date}T${form.endTime}`).toISOString(),
        },
      });
      setConfirmation(booking);
      setForm(EMPTY);
      await loadBookings();
    } catch (err) {
      // e.g. 409: someone already booked that slot
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = async (id) => {
    try {
      await apiRequest('PATCH', `/bookings/${id}/cancel`, { token });
      await loadBookings();
    } catch (err) {
      setSubmitError(err.message);
    }
  };

  if (loading) return <p className="hint">Loading…</p>;
  if (loadError) {
    return (
      <div className="state-box error" role="alert">
        <h2>Could not load the booking page</h2>
        <p>{loadError}. Is the API running?</p>
      </div>
    );
  }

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
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.capacity} seats)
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

          <button type="submit" className="btn-solid wide" disabled={submitting}>
            {submitting ? 'Booking…' : 'Book space'}
          </button>

          {submitError && (
            <p className="form-error" role="alert">
              {submitError}
            </p>
          )}
          {confirmation && (
            <p className="form-success" role="status">
              Booked {confirmation.space.name}, {formatDateTime(confirmation.startTime)} –{' '}
              {formatTime(confirmation.endTime)}.
            </p>
          )}
        </form>

        <div>
          <h2>My bookings</h2>
          {bookings.length === 0 ? (
            <p className="hint">No bookings yet.</p>
          ) : (
            <ul className="list">
              {bookings.map((b) => (
                <li key={b.id} className="list-item">
                  <div>
                    <strong>{b.space.name}</strong> <StatusBadge status={b.status} />
                    <p className="author">
                      {formatDateTime(b.startTime)} – {formatTime(b.endTime)}
                    </p>
                  </div>
                  {b.status === 'CONFIRMED' && new Date(b.endTime) > new Date() && (
                    <button type="button" className="btn-outline danger" onClick={() => cancel(b.id)}>
                      Cancel
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}