import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { items, count, removeBook, clearList } = useReadingList();
  const { user, token } = useAuth();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [requested, setRequested] = useState(0);

  const handleClear = () => {
    if (window.confirm('Remove every book from your reading list?')) clearList();
  };

  const handleRequest = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const created = await apiRequest('POST', '/borrow-requests', {
        token,
        body: { bookIds: items.map((b) => b.id) },
      });
      setRequested(created.length);
      clearList(); // the books are now requests, so they leave the list
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <h1>My reading list</h1>

      {requested > 0 && (
        <p className="form-success" role="status">
          Sent {requested} borrow {requested === 1 ? 'request' : 'requests'} to the library.{' '}
          <Link to="/my-requests">Track them here</Link>.
        </p>
      )}

      {!user && count > 0 && (
        <p className="hint">
          You&apos;re browsing as a guest. <Link to="/login">Log in</Link> and this list will be
          saved to your account, so you can request to borrow these books.
        </p>
      )}

      {count === 0 ? (
        <div className="state-box">
          <h2>Your reading list is empty</h2>
          <p>Add books from the catalog and they&apos;ll show up here.</p>
          <Link to="/">Browse the catalog</Link>
        </div>
      ) : (
        <>
          <div className="list-header">
            <p className="count">
              {count} {count === 1 ? 'book' : 'books'}
            </p>
            <div className="actions">
              {user ? (
                <button type="button" className="btn-solid" onClick={handleRequest} disabled={submitting || count > 10}>
                  {submitting ? 'Sending…' : `Request to borrow (${count})`}
                </button>
              ) : (
                <Link to="/login" state={{ from: { pathname: '/reading-list' } }} className="btn-solid">
                  Log in to borrow
                </Link>
              )}
              <button type="button" className="btn-outline danger" onClick={handleClear}>
                Clear list
              </button>
            </div>
          </div>

          {count > 10 && <p className="form-error">You can request at most 10 books at a time. Remove a few first.</p>}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <ul className="list">
            {items.map((book) => (
              <li key={book.id} className="list-item">
                <div>
                  <Link to={`/books/${book.id}`} className="list-title">
                    {book.title}
                  </Link>
                  <p className="author">
                    {book.author}
                    {book.genre ? ` · ${book.genre}` : ''}
                  </p>
                </div>
                <button type="button" className="btn-outline" onClick={() => removeBook(book.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}