import { useReadingList } from '../context/ReadingListContext.jsx';

export default function AddToListButton({ book }) {
  const { hasBook, addBook, removeBook } = useReadingList();
  const inList = hasBook(book.id);

  return (
    <button
      type="button"
      className={inList ? 'btn-outline in-list' : 'btn-solid'}
      onClick={() => (inList ? removeBook(book.id) : addBook(book))}
      aria-pressed={inList}
    >
      {inList ? '✓ In reading list (remove)' : '+ Add to reading list'}
    </button>
  );
}