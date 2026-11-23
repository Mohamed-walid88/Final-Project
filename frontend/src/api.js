const configuredApiUrl = (process.env.REACT_APP_API_URL || 'http://localhost:4000/api')
  .replace(/\/+$/, '');
const API_BASE_URL = /\/api$/i.test(configuredApiUrl)
  ? configuredApiUrl
  : `${configuredApiUrl}/api`;

const clearStoredTokens = () => {
  localStorage.removeItem('token');
  sessionStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('user');
};

export const getAuthToken = () =>
  localStorage.getItem('token') || sessionStorage.getItem('token');

const storeAuthToken = (token, rememberMe) => {
  clearStoredTokens();
  (rememberMe ? localStorage : sessionStorage).setItem('token', token);
};

async function request(path, { method = 'GET', body } = {}) {
  const token = getAuthToken();
  const headers = {};

  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Unable to connect to the server. Check that the backend is running and try again.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) clearStoredTokens();
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function login(email, password, rememberMe = false) {
  clearStoredTokens();
  const data = await request('/auth/login', {
    method: 'POST',
    body: { email: email.trim(), password },
  });

  if (!data.token) throw new Error('The server did not return a signed session token.');
  storeAuthToken(data.token, rememberMe);
  return data.user;
}

export async function register(id, name, email, password, rememberMe = true) {
  clearStoredTokens();
  const data = await request('/auth/register', {
    method: 'POST',
    body: { id, name, email: email.trim(), password },
  });

  if (!data.token) throw new Error('The server did not return a signed session token.');
  storeAuthToken(data.token, rememberMe);
  return data.user;
}

export async function getProfile() {
  const data = await request('/users/me');
  return data.user;
}

export async function updateProfile(changes) {
  const data = await request('/users/me', { method: 'PUT', body: changes });
  return data.user;
}

export async function deleteAccount() {
  const data = await request('/users/me', { method: 'DELETE' });
  logout();
  return data;
}

export function logout() {
  clearStoredTokens();
}

export function isLoggedIn() {
  return Boolean(getAuthToken());
}
