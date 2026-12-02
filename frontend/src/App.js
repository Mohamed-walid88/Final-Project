import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import AdminOverview from './pages/AdminOverview';
import AdminUsers from './pages/AdminUsers';
import AdminModeration from './pages/AdminModeration';
import Events from './pages/Events';
import EventDetails from './pages/EventDetails';
import Basket from './pages/Basket';
import MyDashboard from './pages/MyDashboard';
import AttendanceHistory from './pages/AttendanceHistory';
import EventReview from './pages/EventReview';
import Clubs from './pages/Clubs';
import ClubDetails from './pages/ClubDetails';
import OrganizerDashboard from './pages/OrganizerDashboard';
import EventForm from './pages/EventForm';
import ManageEvent from './pages/ManageEvent';
import ClubForm from './pages/ClubForm';
import ManageClub from './pages/ManageClub';
import OrganizerRoute from './components/OrganizerRoute';

const AUTH_ROUTES = ['/login', '/register'];

function App() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f5f6f8' }}>
      {!hideLayout && <Navbar />}

      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetails />} />
          <Route path="/clubs" element={<Clubs />} />
          <Route path="/clubs/:id" element={<ClubDetails />} />
          <Route
            path="/basket"
            element={(
              <ProtectedRoute>
                <Basket />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/my/dashboard"
            element={(
              <ProtectedRoute>
                <MyDashboard />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/my/history"
            element={(
              <ProtectedRoute>
                <AttendanceHistory />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/events/:id/review"
            element={(
              <ProtectedRoute>
                <EventReview />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/profile"
            element={(
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/admin"
            element={(
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminOverview />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/admin/users"
            element={(
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsers />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/admin/moderation"
            element={(
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminModeration />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/organizer"
            element={(
              <OrganizerRoute>
                <OrganizerDashboard />
              </OrganizerRoute>
            )}
          />
          <Route
            path="/organizer/events/new"
            element={(
              <OrganizerRoute>
                <EventForm />
              </OrganizerRoute>
            )}
          />
          <Route
            path="/organizer/events/:id/edit"
            element={(
              <OrganizerRoute>
                <EventForm />
              </OrganizerRoute>
            )}
          />
          <Route
            path="/organizer/events/:id"
            element={(
              <OrganizerRoute>
                <ManageEvent />
              </OrganizerRoute>
            )}
          />
          <Route
            path="/organizer/clubs/new"
            element={(
              <OrganizerRoute>
                <ClubForm />
              </OrganizerRoute>
            )}
          />
          <Route
            path="/organizer/clubs/:id/edit"
            element={(
              <OrganizerRoute>
                <ClubForm />
              </OrganizerRoute>
            )}
          />
          <Route
            path="/organizer/clubs/:id"
            element={(
              <OrganizerRoute>
                <ManageClub />
              </OrganizerRoute>
            )}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

        {/* Organizer routes */}
        <Route
          path="/organizer"
          element={(
            <OrganizerRoute>
              <OrganizerDashboard />
            </OrganizerRoute>
          )}
        />
        <Route
          path="/organizer/events/new"
          element={(
            <OrganizerRoute>
              <EventForm />
            </OrganizerRoute>
          )}
        />
        <Route
          path="/organizer/events/:id/edit"
          element={(
            <OrganizerRoute>
              <EventForm />
            </OrganizerRoute>
          )}
        />
        <Route
          path="/organizer/events/:id"
          element={(
            <OrganizerRoute>
              <ManageEvent />
            </OrganizerRoute>
          )}
        />
        <Route
          path="/organizer/clubs/new"
          element={(
            <OrganizerRoute>
              <ClubForm />
            </OrganizerRoute>
          )}
        />
        <Route
          path="/organizer/clubs/:id/edit"
          element={(
            <OrganizerRoute>
              <ClubForm />
            </OrganizerRoute>
          )}
        />
        <Route
          path="/organizer/clubs/:id"
          element={(
            <OrganizerRoute>
              <ManageClub />
            </OrganizerRoute>
          )}
        />
      </Routes>
    </>
  );
}

export default App;
