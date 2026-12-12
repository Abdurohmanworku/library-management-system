import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime, formatTime } from '../format.js';

export default function AdminBookingsPage() {
  const { token } = useAuth();
  const [spaces, setSpaces] = useState([]);
  const [spaceId, setSpaceId] = useState('');
  const [status, setStatus] = useState('');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    apiRequest('GET', '/spaces').then(setSpaces).catch(() => {});
  }, []);

  const load = useCallback(
    (signal) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (spaceId) params.set('spaceId', spaceId);
      if (status) params.set('status', status);
      const query = params.toString() ? `?${params}` : '';
      return apiRequest('GET', `/bookings${query}`, { token, signal })
        .then((data) => {
          setBookings(data);
          setLoading(false);
        })
        .catch((err) => {
          if (err.name === 'AbortError') return;
          setError(err.message);
          setLoading(false);
        });
    },
    [spaceId, status, token],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const cancel = async (id) => {
    setActionError(null);
    try {
      const updated = await apiRequest('PATCH', `/bookings/${id}/cancel`, { token });
      setBookings((list) => list.map((b) => (b.id === id ? { ...b, ...updated } : b)));
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <section>
      <h1>Space bookings</h1>

      <div className="toolbar">
        <label className="sort">
          Space
          <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)}>
            <option value="">All spaces</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="sort">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </label>
      </div>

      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}

      {loading ? (
        <p className="hint">Loading…</p>
      ) : error ? (
        <div className="state-box error" role="alert">
          <h2>Could not load bookings</h2>
          <p>{error}</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="state-box">
          <h2>No bookings found</h2>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Space</th>
                <th>Patron</th>
                <th>When</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>{b.space.name}</td>
                  <td>
                    {b.user.name}
                    <div className="author">{b.user.email}</div>
                  </td>
                  <td>
                    {formatDateTime(b.startTime)} – {formatTime(b.endTime)}
                  </td>
                  <td>
                    <StatusBadge status={b.status} />
                  </td>
                  <td>
                    {b.status === 'CONFIRMED' && (
                      <button type="button" className="btn-outline danger" onClick={() => cancel(b.id)}>
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}