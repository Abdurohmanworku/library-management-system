import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatMoney } from '../format.js';

const STATUS_FILTERS = ['', 'PENDING', 'APPROVED', 'RETURNED', 'REJECTED'];

export default function AdminBorrowRequestsPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState('PENDING');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [returnDates, setReturnDates] = useState({}); // optional backdated returns

  const load = useCallback(
    (signal) => {
      setLoading(true);
      setError(null);
      const query = status ? `?status=${status}` : '';
      return apiRequest('GET', `/borrow-requests${query}`, { token, signal })
        .then((data) => {
          setRequests(data);
          setLoading(false);
        })
        .catch((err) => {
          if (err.name === 'AbortError') return;
          setError(err.message);
          setLoading(false);
        });
    },
    [status, token],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const update = async (id, body) => {
    setBusyId(id);
    setActionError(null);
    try {
      const updated = await apiRequest('PATCH', `/borrow-requests/${id}`, { token, body });
      setRequests((list) => list.map((r) => (r.id === id ? updated : r)));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const markReturned = (id) => {
    const date = returnDates[id];
    // Noon local time on the chosen day; blank means "returned right now"
    const returnedAt = date ? new Date(`${date}T12:00:00`).toISOString() : undefined;
    update(id, { status: 'RETURNED', returnedAt });
  };

  return (
    <section>
      <h1>Borrow requests</h1>

      <div className="toolbar">
        <label className="sort">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>
                {s || 'All'}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn-outline" onClick={() => load()}>
          Refresh
        </button>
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
          <h2>Could not load requests</h2>
          <p>{error}</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="state-box">
          <h2>Nothing here</h2>
          <p>No {status ? status.toLowerCase() : ''} requests.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th>Patron</th>
                <th>Status</th>
                <th>Due</th>
                <th>Fine</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.book.title}
                    <div className="author">{r.book.author}</div>
                  </td>
                  <td>
                    {r.user.name}
                    <div className="author">{r.user.email}</div>
                  </td>
                  <td>
                    <StatusBadge status={r.status} />
                    <div className="author">Requested {formatDate(r.requestedAt)}</div>
                  </td>
                  <td>
                    {formatDate(r.dueDate)}
                    {r.returnedAt && <div className="author">Returned {formatDate(r.returnedAt)}</div>}
                  </td>
                  <td>{r.status === 'RETURNED' ? formatMoney(r.fineAmount) : '—'}</td>
                  <td>
                    <div className="actions">
                      {r.status === 'PENDING' && (
                        <>
                          <button type="button" className="btn-solid" disabled={busyId === r.id} onClick={() => update(r.id, { status: 'APPROVED' })}>
                            Approve
                          </button>
                          <button type="button" className="btn-outline danger" disabled={busyId === r.id} onClick={() => update(r.id, { status: 'REJECTED' })}>
                            Reject
                          </button>
                        </>
                      )}
                      {r.status === 'APPROVED' && (
                        <>
                          <input
                            type="date"
                            aria-label="Return date (optional)"
                            value={returnDates[r.id] ?? ''}
                            onChange={(e) => setReturnDates((d) => ({ ...d, [r.id]: e.target.value }))}
                          />
                          <button type="button" className="btn-solid" disabled={busyId === r.id} onClick={() => markReturned(r.id)}>
                            Mark returned
                          </button>
                        </>
                      )}
                    </div>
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