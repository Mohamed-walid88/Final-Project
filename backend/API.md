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

## Frontend integration

The API client is implemented in `frontend/src/api.js`. It uses the configured
`REACT_APP_API_URL` (defaults to `http://localhost:4000/api`), includes the JWS
token as a Bearer token on protected requests, and stores the token in
`sessionStorage` unless **Remember me** is selected (then `localStorage` is
used). The backend signs JWTs and verifies them in the authentication
middleware; JWTs are signed, not encrypted.

---

## How to use it in your pages

**Login page:**
```js
import { login } from "../api";

try {
  await login(email, password, rememberMe);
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

# Clubs & memberships

| Page | What it does | api.js function | Request | Token? |
|------|--------------|-----------------|---------|--------|
| Clubs Directory | List active clubs | `listClubs(filters)` | `GET /clubs` | No |
| Organizer Dashboard | List clubs managed by the caller, including inactive clubs | `getManagedClubs()` | `GET /clubs/managed` | Organizer or admin |

`GET /clubs/managed` returns `{ "clubs": [...] }`. Organizers only see clubs they own; admins can see all clubs. The public listing remains active-only.

---

# Events, registrations, basket & reviews

Every function below already exists in `frontend/src/api.js`. Each one returns the **whole JSON response** shown here.
For example, `listEvents()` returns `{ events, page, limit, total }`, not just the array.

**Token column:** **No** means public. **Yes** means logged in (any role). **Organizer** means `organizer` or `admin`, and for a specific event it must be **that event's organizer** (anyone else gets `403`).

> Public signup only creates students. To get an organizer account, register normally, then change `role` to `"organizer"` in Atlas (`users` collection).

## Events

| Page | What it does | api.js function | Request | Token? |
|------|--------------|-----------------|---------|--------|
| Events Browse | List published events | `listEvents(filters)` | `GET /events` | No |
| Event Details | One event + capacity + rating | `getEvent(id)` | `GET /events/:eventId` | No (send it if logged in) |
| Create Event | Create | `createEvent(data)` | `POST /events` | Organizer |
| Edit Event | Edit / publish | `updateEvent(id, changes)` | `PATCH /events/:eventId` | Organizer (owner) |
| Manage Event | Cancel event | `cancelEvent(id)` | `PATCH /events/:eventId` with `{ status: "cancelled" }` | Organizer (owner) |
| Organizer Dashboard | My events + totals | `getOrganizerDashboard()` | `GET /organizer/dashboard` | Organizer |

**`listEvents` filters (all optional):**

| Filter | Example | Meaning |
|--------|---------|---------|
| `q` | `"react"` | Searches title, instructor name and category |
| `category` | `"Workshop"` | Exact category |
| `club` | club `_id` | Events of one club |
| `from` / `to` | `"2026-12-01"` | Date range. Without `from`, only **today and later** are returned |
| `page` / `limit` | `1` / `12` | Pagination. `limit` max is 50, default 12 |

```js
listEvents({ q: "react", page: 1 })
// → { "events": [ { ...event, "club": { "name", "logo" }, "registeredCount": 3, "remainingCapacity": 17 } ],
//     "page": 1, "limit": 12, "total": 1 }
```

**`getEvent(id)` returns:**
```json
{
  "event": { "_id": "...", "title": "Intro to React", "status": "published", "capacity": 20,
             "club": { "name": "...", "logo": "..." }, "organizer": { "name": "..." }, "...": "..." },
  "registeredCount": 3,
  "remainingCapacity": 17,
  "averageRating": 4.5,
  "reviewCount": 2,
  "myRegistrationStatus": null
}
```
- `myRegistrationStatus` is `null`, `"registered"`, `"cancelled"` or `"attended"`. Use it to decide which button to show (Register / Cancel / Write review).
- Drafts return `404` to everyone except their organizer.
- `averageRating` is `null` when there are no reviews.

**Event fields for `createEvent` / `updateEvent`:**

| Field | Required on create | Notes |
|-------|-------------------|-------|
| `title`, `description`, `category`, `instructorName`, `location` | Yes | text |
| `poster` | Yes | image URL |
| `date` | Yes | `"2026-12-20"`, cannot be in the past |
| `startTime`, `endTime` | Yes | `"10:00"`, `"12:00"` |
| `capacity` | Yes | whole number ≥ 1. On edit it cannot go below the current registrations |
| `club` | No | a club `_id` you organize. Send `""` on edit to remove it |
| `status` | No | create: `"draft"` (default) or `"published"` |

- **Allowed status changes:**
  - `draft` → `published` or `cancelled`
  - `published` → `cancelled` or `completed`
- Cancelled and completed events can't be edited.
- For `updateEvent`, send only the changed fields.
- `createEvent` → `201 { "event": {...} }`. `updateEvent` → `{ "event": {...} }`.

**`getOrganizerDashboard()` returns:**
```json
{
  "totals": { "events": 5, "published": 3, "drafts": 2, "upcoming": 4, "registrations": 37 },
  "upcoming": [ { "...event": "...", "registeredCount": 10, "remainingCapacity": 10 } ],
  "past": [ ]
}
```

## Registration (direct, without the basket)

| Page | What it does | api.js function | Request | Token? |
|------|--------------|-----------------|---------|--------|
| Event Details | Register | `registerForEvent(eventId)` | `POST /events/:eventId/registrations/me` | Yes |
| My Dashboard | Cancel my registration | `cancelRegistration(eventId)` | `DELETE /events/:eventId/registrations/me` | Yes |
| My Dashboard | My upcoming registrations | `getMyRegistrations(filters)` | `GET /users/me/registrations` | Yes |

- `registerForEvent` → `201 { "registration": {...} }`. If the event was in the basket, it's removed from there automatically.
- `cancelRegistration` → `{ "registration": { "status": "cancelled", ... } }`. The student can register again later.
- `getMyRegistrations()` → `{ "registrations": [ { "_id", "status", "registeredAt", "event": { ...event, "club": { "name" } } } ] }`
  - Sorted by event date.
  - Only upcoming events by default. Pass `{ includePast: "true" }` for all.
  - Status `registered` by default. Pass `{ status: "cancelled" }` to change it.

## Basket

| Page | What it does | api.js function | Request | Token? |
|------|--------------|-----------------|---------|--------|
| Basket | View basket | `getBasket()` | `GET /basket` | Yes |
| Event Details | Add to basket | `addEventToBasket(eventId)` | `POST /basket/events` body `{ eventId }` | Yes |
| Basket | Remove from basket | `removeEventFromBasket(eventId)` | `DELETE /basket/events/:eventId` | Yes |
| Basket | Checkout | `checkoutBasket()` | `POST /basket/checkout` | Yes |

**`getBasket`, `addEventToBasket` and `removeEventFromBasket` all return the updated basket:**
```json
{
  "basket": {
    "_id": "...",
    "events": [
      { "...event": "...", "remainingCapacity": 0, "available": false, "unavailableReason": "Event is full" }
    ],
    "updatedAt": "..."
  }
}
```
Use `available` / `unavailableReason` to warn the student **before** checkout.

**`checkoutBasket()` returns `200` even when some events fail:**
```json
{
  "registered": [ { "_id": "...", "event": "...", "status": "registered" } ],
  "failed": [ { "eventId": "...", "title": "Intro to React", "reason": "Event is full" } ],
  "basket": { "events": [ "...only the failed ones are left..." ] }
}
```
Show both lists, for example "2 events registered. 1 failed: Intro to React (Event is full)."

## Check-in & attendance

| Page | What it does | api.js function | Request | Token? |
|------|--------------|-----------------|---------|--------|
| Manage Event | Attendee list | `getEventRegistrations(eventId, filters)` | `GET /events/:eventId/registrations` | Organizer (owner) |
| Manage Event | Check a student in | `checkInAttendee(registrationId)` | `PATCH /registrations/:registrationId/check-in` | Organizer (owner) |
| Attendance History | Events I attended | `getMyAttendanceHistory()` | `GET /users/me/attendance` | Yes |

**`getEventRegistrations(eventId)` returns** (optional filter `{ status: "registered" }`):
```json
{
  "event": { "_id": "...", "title": "...", "date": "...", "capacity": 20, "status": "published" },
  "counts": { "registered": 12, "attended": 5, "cancelled": 2 },
  "remainingCapacity": 8,
  "registrations": [
    { "_id": "REGISTRATION_ID", "status": "registered", "registeredAt": "...", "checkedInAt": null,
      "user": { "_id": "...", "name": "...", "email": "...", "id": "2024001", "avatar": "" } }
  ]
}
```
`checkInAttendee` takes the **registration `_id`**, not the user or event id. It returns `{ "registration": { "status": "attended", "checkedInAt": "...", ... } }`.

**`getMyAttendanceHistory()` returns:**
```json
{ "registrations": [ { "_id": "...", "status": "attended", "checkedInAt": "...", "event": { "...": "..." }, "hasReviewed": false } ] }
```
Show the **Write review** button only when `hasReviewed` is `false`.

## Reviews

| Page | What it does | api.js function | Request | Token? |
|------|--------------|-----------------|---------|--------|
| Event Details / Manage Event | List reviews | `getEventReviews(eventId)` | `GET /events/:eventId/reviews` | No |
| Review Form | Write a review | `createEventReview(eventId, review)` | `POST /events/:eventId/reviews` body `{ rating, comment }` | Yes (must have **attended**) |

- `getEventReviews` → `{ "reviews": [ { "rating": 5, "comment": "...", "createdAt": "...", "user": { "name", "avatar" } } ], "averageRating": 4.5, "count": 2 }`
- `createEventReview(id, { rating: 5, comment: "Great!" })` → `201 { "review": {...} }`
  - `rating` must be a whole number from 1 to 5.
  - `comment` is required.
  - Only one review per student per event.

## Admin

All admin endpoints require `Authorization: Bearer <token>` and the `admin` role.

| Page | What it does | Request | Response |
|------|--------------|---------|----------|
| Admin Overview | Platform totals | `GET /admin/overview` | `{ "overview": { "totalUsers", "totalClubs", "totalEvents", "totalRegistrations", "averageRating" } }` |
| Manage Users | Search/filter users | `GET /admin/users?search=...&role=student` | `{ "users": [...] }` |
| Manage Users | Change role or account status | `PATCH /admin/users/:userId` body `{ "role": "organizer" }` or `{ "isActive": false }` | `{ "user": {...} }` |
| Moderation | List clubs, events, or reviews | `GET /admin/moderation/:resource` where resource is `clubs`, `events`, or `reviews` | `{ "clubs": [...] }`, `{ "events": [...] }`, or `{ "reviews": [...] }` |
| Moderation | Update a club, event, or review | `PATCH /admin/moderation/:resource/:itemId` | `{ "club": {...} }`, `{ "event": {...} }`, or `{ "review": {...} }` |

Moderation request bodies:
- Clubs: `{ "isActive": true | false }`
- Events: `{ "status": "draft" | "published" | "cancelled" | "completed" }`
- Reviews: `{ "isHidden": true | false }`

Hidden reviews are excluded from public event review lists and average ratings.

## Errors for these endpoints

All errors have a `message`. Show it to the user.

| Status | When |
|--------|------|
| `400` | Missing or invalid field, invalid id, event in the past, not allowed status change, empty basket, cancelling an attended event |
| `401` | Not logged in or token expired → log out and go to Login |
| `403` | Wrong role (student on organizer pages), not the event's organizer, or reviewing an event you didn't attend |
| `404` | Event or registration not found (drafts also return 404 to others) |
| `409` | Event full, already registered, already checked in, already reviewed |

---

## Running the backend

From the project root:
```bash
npm run dev
```
You need your own `backend/.env` and Atlas access. Ask Sherif for help.

Check it's running: http://localhost:4000/api/health should show `"database": "connected"`.
