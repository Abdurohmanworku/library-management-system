// Single place that knows where the backend lives.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

function buildError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// GET helper: throws a readable Error for non-2xx responses.
export async function getJson(path, { signal } = {}) {
  const res = await fetch(`${API_URL}${path}`, { signal });
  if (!res.ok) {
    throw buildError(
      res.status === 404 ? 'Not found' : `Request failed (${res.status})`,
      res.status,
    );
  }
  return res.json();
}

// POST helper that also turns NestJS error bodies into friendly messages.
export async function postJson(path, body) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw buildError('Cannot reach the server. Is the API running?', 0);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 429) {
      throw buildError('Too many attempts. Please wait a minute and try again.', 429);
    }
    // Nest sends `message` as a string, or an array for validation errors
    const message = Array.isArray(data?.message)
      ? data.message.join('. ')
      : (data?.message ?? `Request failed (${res.status})`);
    throw buildError(message, res.status);
  }
  return data;
}