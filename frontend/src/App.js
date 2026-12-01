import { Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import Basket from "./pages/Basket";
import MyDashboard from "./pages/MyDashboard";
import AttendanceHistory from "./pages/AttendanceHistory";
import EventReview from "./pages/EventReview";
import Clubs from "./pages/Clubs";
import ClubDetails from "./pages/ClubDetails";
import OrganizerDashboard from "./pages/OrganizerDashboard";
import EventForm from "./pages/EventForm";
import ManageEvent from "./pages/ManageEvent";
import ClubForm from "./pages/ClubForm";
import ManageClub from "./pages/ManageClub";
import ProtectedRoute from "./components/ProtectedRoute";
import OrganizerRoute from "./components/OrganizerRoute";

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Login />} />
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
