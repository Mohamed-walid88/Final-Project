# API Guide for the Frontend

**Base URL:** `http://localhost:4000/api` (already set as `REACT_APP_API_URL` in `frontend/.env`)

**Test account:** `test@example.com` / `temporary-password`

---

## Endpoints

| Page     | What it does    | Request                 | Send in body                             | Token? |
|----------|-----------------|-------------------------|------------------------------------------|--------|
| Register | Create account  | `POST /auth/register`   | `id`, `name`, `email`, `password`        | No     |
| Login    | Log in          | `POST /auth/login`      | `email`, `password`                      | No     |
| Profile  | Show my data    | `GET /users/me`         | nothing                                  | Yes    |
| Profile  | Edit my data    | `PUT /users/me`         | any of `name`, `email`, `password`       | Yes    |
| Profile  | Delete account  | `DELETE /users/me`      | nothing                                  | Yes    |

- `id` is the **student ID** (for example `"2024001"`).
- `password` must be **at least 6 characters**.
- For **Edit**, send only the fields that changed.

---

## What you get back

**Register / Login:**
```json
{
  "token": "eyJhbGciOi...",
  "user": { "_id": "6b03...", "id": "2024001", "name": "Test User", "email": "test@example.com", "role": "student" }
}
```

**Get / Edit profile:**
```json
{
  "user": { "_id": "6b03...", "id": "2024001", "name": "Test User", "email": "test@example.com", "role": "student" }
}
```

**Delete:**
```json
{ "message": "Account deleted successfully" }
```

**Any error:** always has a `message`. Show it to the user.
```json
{ "message": "Invalid email or password" }
```

| Status | Meaning | What to do |
|--------|---------|------------|
| `400`  | Missing field or password too short | Show `message` |
| `401`  | Wrong login, **or** not logged in / token expired | On Login: show `message`. On Profile: log out and go to Login |
| `409`  | Email or student ID already used | Show `message` |

---

## Copy this file into `frontend/src/api.js`

It handles the URL, the token and errors for you.

```js
const API_URL = process.env.REACT_APP_API_URL;

async function request(path, method = "GET", body) {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();

  if (!res.ok) {
    const error = new Error(data.message);
    error.status = res.status;
    throw error;
  }

  return data;
}

export async function register(id, name, email, password) {
  const data = await request("/auth/register", "POST", { id, name, email, password });
  localStorage.setItem("token", data.token);
  return data.user;
}

export async function login(email, password) {
  const data = await request("/auth/login", "POST", { email, password });
  localStorage.setItem("token", data.token);
  return data.user;
}

export async function getProfile() {
  const data = await request("/users/me");
  return data.user;
}

export async function updateProfile(changes) {
  const data = await request("/users/me", "PUT", changes);
  return data.user;
}

export async function deleteAccount() {
  await request("/users/me", "DELETE");
  logout();
}

export function logout() {
  localStorage.removeItem("token");
}

export function isLoggedIn() {
  return Boolean(localStorage.getItem("token"));
}
```

---

## How to use it in your pages

**Login page:**
```js
import { login } from "../api";

try {
  await login(email, password);
  navigate("/profile");
} catch (err) {
  setError(err.message); // "Invalid email or password"
}
```

**Register page:**
```js
import { register } from "../api";

try {
  await register(studentId, name, email, password);
  navigate("/profile");
} catch (err) {
  setError(err.message); // "email is already registered"
}
```

**Profile page:**
```js
import { getProfile, updateProfile, deleteAccount, logout } from "../api";

// load data when the page opens
useEffect(() => {
  getProfile()
    .then(setUser)
    .catch((err) => {
      if (err.status === 401) {
        logout();
        navigate("/");
      }
    });
}, []);

// save changes
const updated = await updateProfile({ name: newName });

// delete (ask the user to confirm first!)
if (window.confirm("Delete your account?")) {
  await deleteAccount();
  navigate("/");
}

// logout button
logout();
navigate("/");
```

---

## Running the backend

From the project root:
```bash
npm run dev
```
You need your own `backend/.env` and Atlas access. Ask Sherif for help.

Check it's running: http://localhost:4000/api/health should show `"database": "connected"`.
