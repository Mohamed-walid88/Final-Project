// Backend route blueprint: these paths/methods are the shared contract for
// frontend work and the backend route/controller implementations.
const configuredApiUrl = (process.env.REACT_APP_API_URL || 'http://localhost:4000/api')
  .replace(/\/+$/, '');
const API_BASE_URL = /\/api$/i.test(configuredApiUrl)
  ? configuredApiUrl
  : `${configuredApiUrl}/api`;
const API_ORIGIN = API_BASE_URL.replace(/\/api$/i, '');

export const getImageUrl = (imagePath) => {
  if (!imagePath) return '';
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  return `${API_ORIGIN}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
};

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

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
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

const toQueryString = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, item));
    } else {
      search.set(key, value);
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
};

const idPath = (id) => encodeURIComponent(id);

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

export async function register(studentId, name, email, password, rememberMe = true) {
  clearStoredTokens();
  const data = await request('/auth/register', {
    method: 'POST',
    // `id` is the university student ID in the existing auth API; MongoDB `_id`
    // remains the database reference identifier.
    body: { id: studentId, name, email: email.trim(), password },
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

const uploadImage = (path, file) => {
  if (!file) throw new Error('Choose an image file.');

  const body = new FormData();
  body.append('image', file);
  return request(path, { method: 'POST', body });
};

export const uploadMyAvatar = (file) =>
  uploadImage('/users/me/avatar', file);
export const deleteMyAvatar = () =>
  request('/users/me/avatar', { method: 'DELETE' });

// Clubs and memberships
// GET /clubs, GET /clubs/:clubId
export const listClubs = (filters = {}) => request(`/clubs${toQueryString(filters)}`);
export const getClub = (clubId) => request(`/clubs/${idPath(clubId)}`);

// POST /clubs, PATCH /clubs/:clubId (send { isActive: false } to deactivate)
export const createClub = (club) => request('/clubs', { method: 'POST', body: club });
export const updateClub = (clubId, changes) =>
  request(`/clubs/${idPath(clubId)}`, { method: 'PATCH', body: changes });
export const deactivateClub = (clubId) =>
  request(`/clubs/${idPath(clubId)}`, { method: 'PATCH', body: { isActive: false } });
export const uploadClubLogo = (clubId, file) =>
  uploadImage(`/clubs/${idPath(clubId)}/logo`, file);
export const deleteClubLogo = (clubId) =>
  request(`/clubs/${idPath(clubId)}/logo`, { method: 'DELETE' });

// GET /users/me/clubs; POST/DELETE /clubs/:clubId/memberships/me
export const getMyClubs = () => request('/users/me/clubs');
export const joinClub = (clubId) =>
  request(`/clubs/${idPath(clubId)}/memberships/me`, { method: 'POST' });
export const leaveClub = (clubId) =>
  request(`/clubs/${idPath(clubId)}/memberships/me`, { method: 'DELETE' });
export const getClubMembers = (clubId, filters = {}) =>
  request(`/clubs/${idPath(clubId)}/memberships${toQueryString(filters)}`);
export const removeClubMember = (clubId, userId) =>
  request(`/clubs/${idPath(clubId)}/memberships/${idPath(userId)}`, { method: 'DELETE' });

// Events
// GET /events, GET /events/:eventId, POST /events, PATCH /events/:eventId
export const listEvents = (filters = {}) => request(`/events${toQueryString(filters)}`);
export const getEvent = (eventId) => request(`/events/${idPath(eventId)}`);
export const createEvent = (event) => request('/events', { method: 'POST', body: event });
export const updateEvent = (eventId, changes) =>
  request(`/events/${idPath(eventId)}`, { method: 'PATCH', body: changes });
export const uploadEventPoster = (eventId, file) =>
  uploadImage(`/events/${idPath(eventId)}/poster`, file);
export const deleteEventPoster = (eventId) =>
  request(`/events/${idPath(eventId)}/poster`, { method: 'DELETE' });
export const cancelEvent = (eventId) =>
  request(`/events/${idPath(eventId)}`, { method: 'PATCH', body: { status: 'cancelled' } });
export const getOrganizerDashboard = () => request('/organizer/dashboard');

// Registrations and attendance
// POST/DELETE /events/:eventId/registrations/me; GET /users/me/registrations|attendance
export const registerForEvent = (eventId) =>
  request(`/events/${idPath(eventId)}/registrations/me`, { method: 'POST' });
export const cancelRegistration = (eventId) =>
  request(`/events/${idPath(eventId)}/registrations/me`, { method: 'DELETE' });
export const getMyRegistrations = (filters = {}) =>
  request(`/users/me/registrations${toQueryString(filters)}`);
export const getMyAttendanceHistory = (filters = {}) =>
  request(`/users/me/attendance${toQueryString(filters)}`);
export const getEventRegistrations = (eventId, filters = {}) =>
  request(`/events/${idPath(eventId)}/registrations${toQueryString(filters)}`);
export const checkInAttendee = (registrationId) =>
  request(`/registrations/${idPath(registrationId)}/check-in`, { method: 'PATCH' });

// Basket
// GET /basket; POST/DELETE /basket/events; POST /basket/checkout
export const getBasket = () => request('/basket');
export const addEventToBasket = (eventId) =>
  request('/basket/events', { method: 'POST', body: { eventId } });
export const removeEventFromBasket = (eventId) =>
  request(`/basket/events/${idPath(eventId)}`, { method: 'DELETE' });
export const checkoutBasket = () => request('/basket/checkout', { method: 'POST' });

// Reviews. Creation is allowed by the backend only for attended registrations.
// GET/POST /events/:eventId/reviews
export const getEventReviews = (eventId, filters = {}) =>
  request(`/events/${idPath(eventId)}/reviews${toQueryString(filters)}`);
export const createEventReview = (eventId, review) =>
  request(`/events/${idPath(eventId)}/reviews`, { method: 'POST', body: review });

// Admin-only API contracts; authorization must always be enforced by backend.
export const getAdminOverview = () => request('/admin/overview');
export const listUsers = (filters = {}) => request(`/admin/users${toQueryString(filters)}`);
export const updateUser = (userId, changes) =>
  request(`/admin/users/${idPath(userId)}`, { method: 'PATCH', body: changes });
export const listModerationItems = (resource, filters = {}) => {
  if (!['clubs', 'events', 'reviews'].includes(resource)) {
    throw new Error('Moderation resource must be clubs, events, or reviews.');
  }
  return request(`/admin/moderation/${resource}${toQueryString(filters)}`);
};
export const moderateItem = (resource, itemId, changes) => {
  if (!['clubs', 'events', 'reviews'].includes(resource)) {
    throw new Error('Moderation resource must be clubs, events, or reviews.');
  }
  return request(`/admin/moderation/${resource}/${idPath(itemId)}`, {
    method: 'PATCH',
    body: changes,
  });
};
