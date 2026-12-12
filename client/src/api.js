// Single place that knows where the backend lives.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// Small fetch wrapper: throws a readable Error for non-2xx responses.
export async function getJson(path, { signal } = {}) {
  const res = await fetch(`${API_URL}${path}`, { signal });
  if (!res.ok) {
    const error = new Error(
      res.status === 404 ? 'Not found' : `Request failed (${res.status})`,
    );
    error.status = res.status;
    throw error;
  }
  return res.json();
}