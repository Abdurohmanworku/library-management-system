import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { items, count, removeBook, clearList } = useReadingList();
  const { user } = useAuth();

  const handleClear = () => {
    if (window.confirm('Remove every book from your reading list?')) clearList();
  };

  return (
    <section>
      <h1>My reading list</h1>

      {!user && count > 0 && (
        <p className="hint">
          You&apos;re browsing as a guest. <Link to="/login">Log in</Link> and this list will be
          saved to your account.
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
            <button type="button" className="btn-outline danger" onClick={handleClear}>
              Clear list
            </button>
          </div>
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