import { useEffect, useMemo, useState } from 'react';
import { getJson } from '../api.js';
import BookCard from './BookCard.jsx';
import BookCardSkeleton from './BookCardSkeleton.jsx';

export default function BookGrid({ genreId, search, sortBy, hasFilters }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Refetch whenever a filter changes (or the user presses "Try again").
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ limit: '100' });
    if (genreId) params.set('genreId', genreId);
    if (search) params.set('search', search);

    getJson(`/books?${params}`, { signal: controller.signal })
      .then((json) => {
        setBooks(json.data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; // a newer request replaced this one
        setError(err.message);
        setLoading(false);
      });

    // Aborting stale requests prevents old responses overwriting newer ones.
    return () => controller.abort();
  }, [genreId, search, reloadKey]);

  const sorted = useMemo(
    () => [...books].sort((a, b) => a[sortBy].localeCompare(b[sortBy])),
    [books, sortBy],
  );

  if (loading) {
    return (
      <div className="grid" aria-busy="true" aria-label="Loading books">
        {Array.from({ length: 8 }, (_, i) => (
          <BookCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-box error" role="alert">
        <h2>Something went wrong</h2>
        <p>{error}. Is the API running?</p>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
          Try again
        </button>
      </div>
    );
  }

  if (sorted.length === 0) {
    return (
      <div className="state-box">
        <h2>No books found</h2>
        <p>{hasFilters ? 'Try a different search or genre.' : 'The catalog is empty.'}</p>
      </div>
    );
  }

  return (
    <>
      <p className="count">
        {sorted.length} {sorted.length === 1 ? 'book' : 'books'}
      </p>
      <div className="grid">
        {sorted.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </>
  );
}