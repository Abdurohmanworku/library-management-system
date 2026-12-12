import { useEffect, useState } from 'react';
import { getJson } from '../api.js';

export default function GenreFilter({ selected, onSelect }) {
  const [genres, setGenres] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getJson('/genres', { signal: controller.signal })
      .then(setGenres)
      .catch((err) => {
        if (err.name !== 'AbortError') setFailed(true);
      });
    return () => controller.abort();
  }, []);

  if (failed) {
    return <p className="hint">Genres could not be loaded. Search still works.</p>;
  }

  return (
    <div className="genres" role="group" aria-label="Filter by genre">
      <button
        type="button"
        className={selected === '' ? 'pill active' : 'pill'}
        onClick={() => onSelect('')}
      >
        All
      </button>
      {genres.map((genre) => (
        <button
          key={genre.id}
          type="button"
          className={selected === String(genre.id) ? 'pill active' : 'pill'}
          onClick={() => onSelect(String(genre.id))}
        >
          {genre.name}
        </button>
      ))}
    </div>
  );
}