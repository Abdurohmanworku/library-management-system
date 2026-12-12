import { useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';
import GenreFilter from '../components/GenreFilter.jsx';

// HomePage owns the shared filter state; children are controlled by it.
export default function HomePage() {
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [sortBy, setSortBy] = useState('title');

  const hasFilters = search !== '' || genreId !== '';

  return (
    <section>
      <h1>Browse books</h1>

      <div className="toolbar">
        <SearchBar onSearch={setSearch} />
        <label className="sort">
          Sort by
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="title">Title</option>
            <option value="author">Author</option>
          </select>
        </label>
      </div>

      <GenreFilter selected={genreId} onSelect={setGenreId} />

      <BookGrid
        genreId={genreId}
        search={search}
        sortBy={sortBy}
        hasFilters={hasFilters}
      />
    </section>
  );
}