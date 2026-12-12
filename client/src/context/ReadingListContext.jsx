import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { useAuth } from './AuthContext.jsx';

const GUEST_KEY = 'readingList:guest';

// Each account has its own saved list; guests share one "guest" list.
export const storageKeyFor = (user) => (user ? `readingList:user:${user.id}` : GUEST_KEY);

export function loadList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((b) => b && typeof b.id === 'number') : [];
  } catch {
    return []; // corrupted JSON must never crash the app
  }
}

function saveList(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* storage full or blocked: the list still works in memory */
  }
}

// Keep everything in `base`, then add books from `extra` that are not already there.
export function mergeLists(base, extra) {
  const ids = new Set(base.map((b) => b.id));
  return [...base, ...extra.filter((b) => !ids.has(b.id))];
}

// state = { key, items }. The key travels with the items so a list is always
// saved under the owner it belongs to, even while the user changes.
export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      if (state.items.some((b) => b.id === action.payload.id)) return state; // no duplicates
      return { ...state, items: [...state.items, action.payload] };
    case 'REMOVE_BOOK':
      return { ...state, items: state.items.filter((b) => b.id !== action.payload) };
    case 'CLEAR_LIST':
      return { ...state, items: [] };
    case 'LOAD_LIST': // switch to another owner's list
      return { key: action.payload.key, items: action.payload.items };
    default:
      return state;
  }
}

const ReadingListContext = createContext(null);

export function ReadingListProvider({ children }) {
  const { user } = useAuth();

  // Restore from localStorage on first load
  const [state, dispatch] = useReducer(readingListReducer, user, (u) => {
    const key = storageKeyFor(u);
    return { key, items: loadList(key) };
  });

  // Persist on every change
  useEffect(() => {
    saveList(state.key, state.items);
  }, [state]);

  // When the user logs in or out, switch lists. On login, merge the guest's list
  // into the account's list (stretch task) and clear the guest list.
  const userId = user?.id ?? null;
  const previousUserId = useRef(userId);
  useEffect(() => {
    const previous = previousUserId.current;
    if (previous === userId) return;
    previousUserId.current = userId;

    const key = storageKeyFor(user);
    let items = loadList(key);
    if (previous === null && userId !== null) {
      items = mergeLists(items, loadList(GUEST_KEY));
      localStorage.removeItem(GUEST_KEY);
    }
    dispatch({ type: 'LOAD_LIST', payload: { key, items } });
  }, [userId, user]);

  const addBook = useCallback((book) => {
    dispatch({
      type: 'ADD_BOOK',
      payload: { id: book.id, title: book.title, author: book.author, genre: book.genre?.name ?? null },
    });
  }, []);
  const removeBook = useCallback((id) => dispatch({ type: 'REMOVE_BOOK', payload: id }), []);
  const clearList = useCallback(() => dispatch({ type: 'CLEAR_LIST' }), []);

  const value = useMemo(
    () => ({
      items: state.items,
      count: state.items.length,
      hasBook: (id) => state.items.some((b) => b.id === id),
      addBook,
      removeBook,
      clearList,
    }),
    [state.items, addBook, removeBook, clearList],
  );

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) throw new Error('useReadingList must be used inside <ReadingListProvider>');
  return ctx;
}