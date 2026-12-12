import { useEffect, useState } from 'react';

const DELAY_MS = 400;

// Typing updates local state instantly; the parent is only told after the
// user pauses. The cleanup cancels the pending timer on every keystroke.
export default function SearchBar({ onSearch }) {
  const [value, setValue] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(value.trim());
    }, DELAY_MS);

    return () => clearTimeout(timer);
  }, [value, onSearch]);

  return (
    <div className="search">
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search by title or author..."
        aria-label="Search books by title or author"
      />
      {value && (
        <button type="button" className="clear" onClick={() => setValue('')} aria-label="Clear search">
          ×
        </button>
      )}
    </div>
  );
}
