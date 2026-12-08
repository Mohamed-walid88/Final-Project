import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import Basket from "./pages/Basket";
import MyDashboard from "./pages/MyDashboard";
import AttendanceHistory from "./pages/AttendanceHistory";
import EventReview from "./pages/EventReview";
import OrganizerManagement from "./pages/OrganizerManagement";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/events" element={<Events />} />
      <Route path="/events/:id" element={<EventDetails />} />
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
        path="/organizer/manage"
        element={(
          <ProtectedRoute>
            <OrganizerManagement />
          </ProtectedRoute>
        )}
      />
    </Routes>
  );
}

export default App;