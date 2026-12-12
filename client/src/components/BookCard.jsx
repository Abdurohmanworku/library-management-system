import { Link } from 'react-router-dom';
import AddToListButton from './AddToListButton.jsx';

export default function BookCard({ book }) {
  const available = book.availableCopies > 0;

  return (
    <article className="card">
      <Link to={`/books/${book.id}`} className="card-link">
        <div className="cover" aria-hidden="true">
          {book.title.charAt(0)}
        </div>
        <div className="card-body">
          {book.genre && <span className="badge">{book.genre.name}</span>}
          <h3>{book.title}</h3>
          <p className="author">{book.author}</p>
          <p className={available ? 'stock ok' : 'stock out'}>
            {available ? `${book.availableCopies} available` : 'Currently unavailable'}
          </p>
        </div>
      </Link>
      {/* Kept outside the Link: a button inside a link is invalid HTML */}
      <div className="card-actions">
        <AddToListButton book={book} />
      </div>
    </article>
  );
}