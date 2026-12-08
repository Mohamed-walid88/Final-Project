import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { cancelRegistration, getMyClubs, getMyRegistrations } from "../api";
import ErrorState from "../components/ErrorState";
import Loading from "../components/Loading";
import "../styles/ui.css";
import "../styles/student-portal.css";

function extractList(payload, keys) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

export default function MyDashboard() {
  const navigate = useNavigate();
  const [clubs, setClubs] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [clubsRes, regsRes] = await Promise.all([
        getMyClubs().catch(() => ({ clubs: [] })),
        getMyRegistrations(),
      ]);

      const clubItems = extractList(clubsRes, ["clubs", "memberships", "data"]).map(
        (entry) => entry.club || entry
      );
      const regItems = extractList(regsRes, ["registrations", "data"]);

      setClubs(clubItems);
      setRegistrations(regItems);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Failed to load your dashboard.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCancelRegistration = async (eventId) => {
    setCancellingId(eventId);
    setError("");
    try {
      await cancelRegistration(eventId);
      setRegistrations((prev) =>
        prev.filter((reg) => {
          const ev = reg.event || reg;
          const id = ev._id || ev.id || reg.eventId;
          return String(id) !== String(eventId);
        })
      );
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Could not cancel registration.");
    } finally {
      setCancellingId("");
    }
  };

  const upcomingRegistrations = registrations.filter(
    (reg) => !reg.status || reg.status === "registered"
  );
  const previewRegistrations = upcomingRegistrations.slice(0, 3);
  const previewClubs = clubs.slice(0, 3);

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">My Dashboard</h1>
            <p className="portal-subtitle">
              Track your upcoming event registrations and joined clubs.
            </p>
          </div>
          <div className="actions-row">
            <Link to="/events" className="button button--secondary btn-inline">
              Browse Events
            </Link>
            <Link to="/my/history" className="button button--secondary btn-inline">
              Attendance History
            </Link>
          </div>
        </header>

        {loading ? (
          <Loading message="Loading dashboard…" />
        ) : error ? (
          <ErrorState message={error} onRetry={loadDashboard} />
        ) : null}

        {!loading && !error && (
          <>
            <section className="portal-panel" aria-label="Upcoming registrations">
              <div className="section-header-row">
                <h2 className="event-card__title">
                  Upcoming Registrations ({upcomingRegistrations.length})
                </h2>
                <Link to="/my/all?type=events" className="auth-link">
                  View all events
                </Link>
              </div>

              {upcomingRegistrations.length === 0 ? (
                <p className="portal-subtitle">You have no upcoming event registrations.</p>
              ) : (
                previewRegistrations.map((reg, idx) => {
                  const ev = reg.event || reg;
                  const eventId = ev._id || ev.id || reg.eventId || idx;
                  return (
                    <div key={reg._id || reg.id || eventId} className="item-row">
                      <div>
                        <h3 className="event-card__title" style={{ marginBottom: 4, fontSize: 16 }}>
                          <Link to={`/events/${eventId}`} className="auth-link">
                            {ev.title || "Event"}
                          </Link>
                        </h3>
                        <div className="event-card__meta" style={{ marginBottom: 0 }}>
                          <span className="badge badge--accent">
                            {reg.status || "registered"}
                          </span>
                          {ev.date && <span>{new Date(ev.date).toLocaleDateString()}</span>}
                          {ev.location && <span>{ev.location}</span>}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="button button--secondary btn-inline"
                        disabled={cancellingId === eventId}
                        onClick={() => handleCancelRegistration(eventId)}
                      >
                        {cancellingId === eventId ? "Cancelling..." : "Cancel Registration"}
                      </button>
                    </div>
                  );
                })
              )}
            </section>

            <section className="portal-panel" aria-label="Joined clubs">
              <div className="section-header-row">
                <h2 className="event-card__title">Joined Clubs ({clubs.length})</h2>
                <Link to="/my/all?type=clubs" className="auth-link">
                  View all clubs
                </Link>
              </div>

              {clubs.length === 0 ? (
                <p className="portal-subtitle">You have not joined any clubs yet.</p>
              ) : (
                previewClubs.map((club, idx) => {
                  const clubId = club._id || club.id || idx;
                  return (
                    <div key={clubId} className="item-row">
                      <div>
                        <h3 className="event-card__title" style={{ marginBottom: 4, fontSize: 16 }}>
                          {club.name || "Club"}
                        </h3>
                        {club.category && <span className="badge">{club.category}</span>}
                      </div>
                      <Link to={`/clubs/${clubId}`} className="auth-link">
                        View Club
                      </Link>
                    </div>
                  );
                })
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}