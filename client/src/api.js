// Single place that knows where the backend lives.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

function buildError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// One request helper for everything: adds the JWT, parses JSON, and turns
// NestJS error bodies into readable messages.
export async function apiRequest(method, path, { token, body, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw buildError('Cannot reach the server', 0);
  }

  const data = await res.json().catch(() => null);
  if (res.ok) return data;

  if (res.status === 429) {
    throw buildError('Too many attempts. Please wait a minute and try again.', 429);
  }
  if (res.status === 401 && token) {
    throw buildError('Your session has expired. Please log in again.', 401);
  }
  if (res.status === 403) {
    throw buildError('You do not have permission to do that.', 403);
  }
  // Nest sends `message` as a string, or an array for validation errors
  const message = Array.isArray(data?.message)
    ? data.message.join('. ')
    : (data?.message ?? `Request failed (${res.status})`);
  throw buildError(message, res.status);
}

export const getJson = (path, options) => apiRequest('GET', path, options);
export const postJson = (path, body, options) => apiRequest('POST', path, { ...options, body });