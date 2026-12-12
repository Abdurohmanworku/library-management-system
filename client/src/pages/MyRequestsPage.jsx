import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatMoney } from '../format.js';

export default function MyRequestsPage() {
  const { token } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('GET', '/borrow-requests/mine', { token, signal: controller.signal })
      .then((data) => {
        setRequests(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  if (loading) return <p className="hint">Loading your requests…</p>;
  if (error) return <div className="state-box error" role="alert"><h2>Could not load requests</h2><p>{error}</p></div>;
  if (requests.length === 0) {
    return (
      <div className="state-box">
        <h2>No borrow requests yet</h2>
        <p>Add books to your reading list, then request to borrow them.</p>
        <Link to="/">Browse the catalog</Link>
      </div>
    );
  }

  return (
    <section>
      <h1>My borrow requests</h1>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Book</th>
              <th>Status</th>
              <th>Requested</th>
              <th>Due</th>
              <th>Returned</th>
              <th>Fine</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link to={`/books/${r.book.id}`}>{r.book.title}</Link>
                  <div className="author">{r.book.author}</div>
                </td>
                <td><StatusBadge status={r.status} /></td>
                <td>{formatDate(r.requestedAt)}</td>
                <td>{formatDate(r.dueDate)}</td>
                <td>{formatDate(r.returnedAt)}</td>
                <td>{Number(r.fineAmount) > 0 ? formatMoney(r.fineAmount) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}