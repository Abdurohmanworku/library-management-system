import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getJson } from '../api.js';
import AddToListButton from '../components/AddToListButton.jsx';

export default function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setBook(null);

    getJson(`/books/${id}`, { signal: controller.signal })
      .then((data) => {
        setBook(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.status === 404 ? 'This book does not exist.' : `${err.message}. Is the API running?`);
        setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  return (
    <section>
      <Link to="/" className="back">
        ← Back to catalog
      </Link>

      {loading && (
        <div className="detail" aria-busy="true">
          <div className="cover big shimmer" />
          <div className="detail-body">
            <div className="line short shimmer" />
            <div className="line title shimmer" />
            <div className="line medium shimmer" />
            <div className="line shimmer" />
            <div className="line shimmer" />
          </div>
        </div>
      )}

      {error && (
        <div className="state-box error" role="alert">
          <h2>Could not load book</h2>
          <p>{error}</p>
          <Link to="/">Return to the catalog</Link>
        </div>
      )}

      {book && (
        <article className="detail">
          <div className="cover big" aria-hidden="true">
            {book.title.charAt(0)}
          </div>
          <div className="detail-body">
            {book.genre && <span className="badge">{book.genre.name}</span>}
            <h1>{book.title}</h1>
            <p className="author">by {book.author}</p>

            <p className={book.availableCopies > 0 ? 'stock ok' : 'stock out'}>
              {book.availableCopies > 0
                ? `${book.availableCopies} of ${book.totalCopies} copies available`
                : `All ${book.totalCopies} copies are checked out`}
            </p>

            <AddToListButton book={book} />

            {book.description && <p className="description">{book.description}</p>}

            <dl className="meta">
              <dt>ISBN</dt>
              <dd>{book.isbn}</dd>
              {book.publishedYear && (
                <>
                  <dt>Published</dt>
                  <dd>{book.publishedYear}</dd>
                </>
              )}
              <dt>Genre</dt>
              <dd>{book.genre?.name ?? 'Uncategorized'}</dd>
            </dl>
          </div>
        </article>
      )}
    </section>
  );
}