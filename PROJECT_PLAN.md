# University Events & Student Clubs — Project Plan

## 1. Project description

The University Events & Student Clubs platform gives students one place to discover campus clubs and activities. Students can use their student ID to create an account, browse and join clubs, find events and workshops, register directly or add events to a basket, track upcoming registrations, and review events they attended. Organizers manage their clubs and events, track registration capacity, and check attendees in. Admins oversee users and moderate clubs, events, and reviews.

**Core demo flow:** An organizer creates and publishes an event → a student discovers it and registers (directly or through the basket) → the organizer checks the student in → the student submits a review.

**Student identity rule:** For this version, the required student ID is the only student-verification input. It must be collected and unique. This is an identity claim, not an external validation against university records. Public signup creates student accounts only; organizer and admin roles are granted by an authorized process.

## 2. Database design — seven collections

| Collection | Fields and rules | Relationships / indexes |
|---|---|---|
| **User** | `name` (required), `email` (required, unique, normalized), `Id` (required for students, unique when present), `passwordHash` (required, never returned), `role` (`student`, `organizer`, `admin`), `avatar` (URL), `isActive` (default true), `createdAt`, `updatedAt` | One user can organize many clubs/events, join many clubs, register for many events, write reviews, and own one basket. Keep MongoDB `_id` separate from `Id`. |
| **Club** | `name`, `description`, `category`, `logo` (URL), `organizer` (required User reference), `isActive`, `createdAt`, `updatedAt` | One organizer owns many clubs. Index organizer and active status for management/listing. |
| **Membership** | `user` (User ref), `club` (Club ref), `joinedAt`, `status` (`active` or `left`) | Unique compound index `{ user: 1, club: 1 }`; leaving updates status instead of inserting another row. Supports member lists and “my clubs.” |
| **Event** | `title`, `description`, `category`, `instructorName`, `poster` (URL), `date`, `startTime`, `endTime`, `location`, `capacity` (positive integer), `status` (`draft`, `published`, `cancelled`, `completed`), `organizer` (User ref), `club` (optional Club ref), `createdAt`, `updatedAt` | Club may have many events. Index status/date, club/date, and organizer/date for discovery and dashboards. Public browse returns published events only. |
| **Registration** | `user` (User ref), `event` (Event ref), `status` (`registered`, `cancelled`, `attended`), `registeredAt`, `checkedInAt` (optional) | Unique compound index `{ user: 1, event: 1 }`. Re-registering after cancellation updates the existing record. Capacity counts records with status `registered`. |
| **Review** | `user` (User ref), `event` (Event ref), `rating` (integer 1–5), `comment`, `createdAt` | Unique compound index `{ user: 1, event: 1 }`. Before creating, require that user's registration for that event has status `attended`. |
| **Basket** | `user` (User ref, unique), `events` (Event refs), `updatedAt` | One basket per user. Prevent duplicate event IDs in its array. At checkout, validate each event, capacity, and registration uniqueness; create registrations and clear successfully checked-out items. |

### Data and behavior decisions

- **Capacity:** Do not store a mutable `registeredCount` on Event initially. Compute it with `countDocuments({ event, status: 'registered' })`. This avoids count synchronization bugs. Concurrent checkouts can still race; the basic version should report full events clearly, and atomic capacity reservation can be considered if time permits.
- **Attendance:** No Attendance collection. Check-in changes the Registration status to `attended` and sets `checkedInAt`.
- **Club ownership:** `Club.organizer` is sufficient; do not add per-club organizer roles for this version.
- **Instructor:** Store instructor name as event text; no Instructor collection.
- **Poster/logo:** Use URL fields for the first version. Upload support requires a separate storage decision and is not assumed by this model.
- **Soft state:** Prefer status/isActive updates where history or moderation matters; avoid deleting registration history just to cancel a registration.
- **Security:** Hash passwords; never return `passwordHash`. Enforce ownership and role authorization on the server, not only by hiding frontend controls.

## 3. Pages and workflows

### Public and authentication

| Page | Route | Workflow / content |
|---|---|---|
| Landing / Home | `/` | Entry point. Featured upcoming events, popular clubs, quick search, links to browse and sign in. |
| Login | `/login` | Email/password, remember-me behavior, useful errors, redirect according to role. |
| Register | `/register` | Name, student ID, email, password. Student ID required. Public registration creates a student role only. |

### Student pages

| Page | Route | Workflow / content |
|---|---|---|
| Events Browse & Search | `/events` | Published-event cards; search title/instructor/category; date and club filters; show poster, date, and remaining capacity. |
| Event Details | `/events/:id` | Full event details, capacity, reviews/average rating; Register and Add to Basket actions disabled when full or unavailable. |
| Clubs Directory | `/clubs` | Search/filter active clubs; show logo, name, category, and member count where available. |
| Club Details | `/clubs/:id` | Club description, organizer, member count, upcoming events, and Join/Leave action. |
| Registration Basket | `/basket` | Review/remove events, checkout, show per-event capacity/validation failures. Clear checked-out items. |
| My Dashboard | `/my/dashboard` | Joined clubs and upcoming registrations, with cancellation action. |
| Attendance History | `/my/history` | Past attended events; offer review only when eligible and not already reviewed. |
| Review Form | Modal or `/events/:id/review` | Rating 1–5 and comment. Available only after check-in/attendance. |
| Profile | `/profile` | View/edit name, avatar, and password; display student ID read-only. |

### Organizer pages

| Page | Route | Workflow / content |
|---|---|---|
| Organizer Dashboard | `/organizer` | Summary of owned clubs/events, registrations, and upcoming events. |
| Create / Edit Event | `/organizer/events/new`, `/organizer/events/:id/edit` | Shared form for title, description, category, instructor, date/time, location, capacity, poster URL, optional club, and draft/published status. |
| Manage Event | `/organizer/events/:id` | Capacity progress, registration list, check-in action per attendee, cancel event, reviews and average rating. |
| Create / Edit Club | `/organizer/clubs/new`, `/organizer/clubs/:id/edit` | Shared form for name, description, category, and logo URL. |
| Manage Club | `/organizer/clubs/:id` | Members list with remove action and the club's events. |

### Admin pages

| Page | Route | Workflow / content |
|---|---|---|
| Admin Overview | `/admin` | Platform totals: users, clubs, events, registrations, average rating. |
| Manage Users | `/admin/users` | User table; grant/change role and activate/deactivate accounts. Protect role changes on the server. |
| Moderation | `/admin/moderation` | Tabs for clubs, events, reviews; hide/deactivate or delete according to agreed retention rules. |

### Shared UI components

Role-aware Navbar, Footer, Event Card, Club Card, Star Rating, Protected Route, Toast notifications, Confirmation modal, and Loading spinner. Shared components should have consistent visual behavior, accessible labels, keyboard support, and loading/empty/error states.

### Main user journeys

1. **Student registration:** Landing → Register with student ID → student account created → student dashboard/events.
2. **Join club:** Clubs Directory → Club Details → Join → club appears in My Dashboard.
3. **Register for event:** Events Browse → Event Details → direct Register or Add to Basket → Basket checkout → upcoming registration shown on dashboard.
4. **Attendance and review:** Organizer opens Manage Event → checks student in → registration becomes attended → student sees event in history → submits one review.
5. **Organizer event publishing:** Organizer login → create event as draft → edit and publish → event appears in public browse.

## 4. Tasks

### Backend — 3 people

#### (Mohamed Waleed) — database foundation, API contract, and `api.js` blueprint

- Verify/document the existing MongoDB connection and environment setup.
- Own the seven Mongoose models, validation, timestamps, references, required indexes, and any seed/demo data.
- Extend User for organizer and `isActive`.
- Define the API contract: route, HTTP method, auth/role requirement, request fields, response shape, status/error behavior, and ownership rules for each feature.
- Own the initial `frontend/src/api.js` blueprint: declare/export the agreed API methods with signatures, endpoint/method notes, and placeholder bodies (for example, reject with a clear “not implemented” error). This lets the UI import stable method names before backend endpoints are ready. Backend members implement matching server endpoints; frontend members call these methods. Use mock data or an agreed mock adapter until endpoints are connected.
- Keep existing auth/profile behavior working and coordinate any necessary migration from current `password` storage to target `passwordHash` without breaking login or test-user scripts.

**Deliverables:** database models/indexes, API contract, agreed `api.js` method signatures/placeholders.

#### (Omar Mekky) — clubs and memberships

- Implement club list/search/details endpoints.
- Implement join/leave, my clubs, member list, and organizer member-removal behavior using Membership.
- Implement organizer club create/edit/deactivate endpoints; verify the caller owns the club.
- Add role/ownership checks and meaningful validation/errors. Admin moderation for clubs is a later stretch item.

#### (Sherif Tarek) — events and participation

- Implement published-event browse/search/filter/details and organizer create/edit/manage endpoints.
- Implement basket view/add/remove and checkout, including capacity and duplicate-registration handling.
- Implement direct registration/cancellation, organizer check-in, attendance history, and review create/list endpoints.
- Enforce event ownership for organizer actions and attended status for review creation. Admin event/review moderation is a later stretch item.
- Deliver incrementally: event endpoints first, then registration/basket, then check-in/reviews.

### Frontend — 3 people

#### (Ibrahem) — app shell, auth, profile, and admin pages

**Pages:** Landing `/`, Login `/login`, Register `/register`, Profile `/profile`, Admin Overview `/admin`, Manage Users `/admin/users`, Moderation `/admin/moderation`.

- Extend existing auth/profile pages rather than rebuilding them. Keep student ID required on registration and display it read-only in Profile.
- Build Landing, shared layout/Navbar/Footer, role-aware routes, auth redirects, and shared loading/error/empty states.
- Build admin pages against the API contract; server authorization remains mandatory.
- Note current `/` is Login, so update routing to make `/` Landing and move Login to `/login`.

#### (Marwan Mokhar) — student event and participation journey

**Pages:** Events Browse `/events`, Event Details `/events/:id`, Registration Basket `/basket`, My Dashboard `/my/dashboard`, Attendance History `/my/history`, Review Form modal or `/events/:id/review`.

- Build search/filter, event cards/details, capacity display, direct registration, and add-to-basket actions.
- Build basket removal/checkout and present partial checkout/full-event failures clearly.
- Build upcoming registrations/cancellation, joined-clubs summary (coordinate with the clubs work), attendance history, and eligible review flow.

#### (Mina Eilya) — clubs and organizer workflows

**Pages:** Clubs Directory `/clubs`, Club Details `/clubs/:id`, Organizer Dashboard `/organizer`, Event Create/Edit routes, Manage Event `/organizer/events/:id`, Club Create/Edit routes, Manage Club `/organizer/clubs/:id`.

- Build club browsing/details/join/leave and member count views.
- Build organizer dashboards and reusable create/edit forms for events and clubs.
- Build event capacity/attendee/check-in/review management and club member management.
- Show organizer UI only for organizer role, but treat the backend as the authority for access checks.
