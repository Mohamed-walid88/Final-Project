import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getManagedClubs, getOrganizerDashboard, getProfile } from "../api";
import "../styles/ui.css";
import "../styles/student-portal.css";
import "../styles/organizer-clubs.css";

function extractClubs(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  return payload.clubs || payload.data || [];
}

function getStatusBadgeClass(status) {
  if (status === "published") return "badge badge--success";
  if (status === "draft") return "badge badge--warning";
  if (status === "cancelled") return "badge badge--full";
  return "badge";
}

export default function OrganizerDashboard() {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState({
    totals: { events: 0, published: 0, drafts: 0, upcoming: 0, registrations: 0 },
    upcoming: [],
    past: [],
  });
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [user, dashRes, clubsRes] = await Promise.all([
        getProfile(),
        getOrganizerDashboard(),
        getManagedClubs(),
      ]);

      setDashboard({
        totals: dashRes.totals || {
          events: 0,
          published: 0,
          drafts: 0,
          upcoming: 0,
          registrations: 0,
        },
        upcoming: Array.isArray(dashRes.upcoming) ? dashRes.upcoming : [],
        past: Array.isArray(dashRes.past) ? dashRes.past : [],
      });

      const allClubs = extractClubs(clubsRes);
      const myUserId = user?._id || user?.id;
      const ownedClubs =
        user?.role === "admin"
          ? allClubs
          : allClubs.filter((club) => {
              const ownerId = club.organizer?._id || club.organizer?.id || club.organizer;
              return ownerId && String(ownerId) === String(myUserId);
            });
      setClubs(ownedClubs);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Failed to load organizer dashboard.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const renderEventRow = (ev) => {
    const eventId = ev._id || ev.id;
    const registered = Number(ev.registeredCount || 0);
    const capacity = Number(ev.capacity || 0);
    const pct = capacity > 0 ? Math.min(100, Math.round((registered / capacity) * 100)) : 0;
    const editable = !["cancelled", "completed"].includes(ev.status);

    return (
      <div key={eventId} className="item-row">
        <div style={{ flex: "1 1 300px" }}>
          <div className="event-card__meta" style={{ marginBottom: 6 }}>
            <span className={getStatusBadgeClass(ev.status)}>{ev.status}</span>
            {ev.category && <span className="badge">{ev.category}</span>}
            {ev.club?.name && <span className="badge badge--accent">{ev.club.name}</span>}
          </div>

          <h3 className="event-card__title" style={{ fontSize: 17, marginBottom: 4 }}>
            <Link to={`/organizer/events/${eventId}`} className="auth-link">
              {ev.title}
            </Link>
          </h3>

          <div className="event-card__meta" style={{ marginBottom: 6 }}>
            {ev.date && (
              <span>
                {new Date(ev.date).toLocaleDateString()}
                {ev.startTime ? ` • ${ev.startTime}` : ""}
              </span>
            )}
            {ev.location && <span>{ev.location}</span>}
          </div>

          {capacity > 0 && (
            <div style={{ maxWidth: 320 }}>
              <div className="progress-track">
                <div
                  className={`progress-fill${pct >= 100 ? " progress-fill--full" : ""}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="portal-subtitle">
                {registered} / {capacity} registered ({pct}%)
              </span>
            </div>
          )}
        </div>

        <div className="actions-row">
          <Link
            to={`/organizer/events/${eventId}`}
            className="button button--primary btn-inline button--link"
          >
            Manage
          </Link>
          {editable && (
            <Link
              to={`/organizer/events/${eventId}/edit`}
              className="button button--secondary btn-inline button--link"
            >
              Edit
            </Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Organizer Dashboard</h1>
            <p className="portal-subtitle">
              Manage your clubs, publish events, track registrations, and check attendees in.
            </p>
          </div>
          <div className="actions-row">
            <Link
              to="/organizer/events/new"
              className="button button--primary btn-inline button--link"
            >
              + Create Event
            </Link>
            <Link
              to="/organizer/clubs/new"
              className="button button--secondary btn-inline button--link"
            >
              + Create Club
            </Link>
            <Link
              to="/organizer/timeline"
              className="button button--secondary btn-inline button--link"
            >
              View Timeline
            </Link>
          </div>
        </header>

        {loading && <p className="alert alert--info">Loading organizer overview...</p>}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <section className="stats-grid" aria-label="Organizer totals">
              <div className="stat-card">
                <div className="stat-card__label">My Clubs</div>
                <div className="stat-card__value">{clubs.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Total Events</div>
                <div className="stat-card__value">{dashboard.totals.events}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Published</div>
                <div className="stat-card__value">{dashboard.totals.published}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Drafts</div>
                <div className="stat-card__value">{dashboard.totals.drafts}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Upcoming</div>
                <div className="stat-card__value">{dashboard.totals.upcoming}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">Registrations</div>
                <div className="stat-card__value">{dashboard.totals.registrations}</div>
              </div>
            </section>

            <section className="portal-panel" aria-label="My clubs">
              <div className="section-header-row">
                <h2 className="event-card__title" style={{ marginBottom: 0 }}>
                  My Clubs ({clubs.length})
                </h2>
                <Link to="/organizer/clubs/new" className="auth-link">
                  + New Club
                </Link>
              </div>

              {clubs.length === 0 ? (
                <div className="empty-state">
                  You have not created any clubs yet.{" "}
                  <Link to="/organizer/clubs/new" className="auth-link">
                    Create your first club
                  </Link>
                </div>
              ) : (
                clubs.slice(0, 3).map((club) => {
                  const clubId = club._id || club.id;
                  return (
                    <div key={clubId} className="item-row">
                      <div>
                        <h3 className="event-card__title" style={{ fontSize: 17, marginBottom: 4 }}>
                          <Link to={`/organizer/clubs/${clubId}`} className="auth-link">
                            {club.name}
                          </Link>
                        </h3>
                        <div className="event-card__meta" style={{ marginBottom: 0 }}>
                          {club.category && <span className="badge">{club.category}</span>}
                          <span
                            className={`badge ${
                              club.isActive === false ? "badge--full" : "badge--success"
                            }`}
                          >
                            {club.isActive === false ? "Inactive" : "Active"}
                          </span>
                          {typeof club.memberCount === "number" && (
                            <span className="badge badge--accent">
                              {club.memberCount} member{club.memberCount === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="actions-row">
                        <Link
                          to={`/organizer/clubs/${clubId}`}
                          className="button button--primary btn-inline button--link"
                        >
                          Manage
                        </Link>
                        <Link
                          to={`/organizer/clubs/${clubId}/edit`}
                          className="button button--secondary btn-inline button--link"
                        >
                          Edit
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
              <Link to="/organizer/all?type=clubs" className="auth-link">
                View all clubs
              </Link>
            </section>

            <section className="portal-panel" aria-label="Upcoming events">
              <div className="section-header-row">
                <h2 className="event-card__title" style={{ marginBottom: 0 }}>
                  Upcoming & Draft Events ({dashboard.upcoming.length})
                </h2>
                <Link to="/organizer/events/new" className="auth-link">
                  + New Event
                </Link>
              </div>

              {dashboard.upcoming.length === 0 ? (
                <div className="empty-state">
                  No upcoming events yet.{" "}
                  <Link to="/organizer/events/new" className="auth-link">
                    Create an event
                  </Link>
                </div>
              ) : (
                dashboard.upcoming.slice(0, 3).map(renderEventRow)
              )}
              <Link to="/organizer/all?type=events" className="auth-link">
                View all events
              </Link>
            </section>

            <section className="portal-panel" aria-label="Past and closed events">
              <h2 className="event-card__title">
                Past, Completed & Cancelled Events ({dashboard.past.length})
              </h2>

              {dashboard.past.length === 0 ? (
                <p className="portal-subtitle">No past or closed events yet.</p>
              ) : (
                dashboard.past.slice(0, 3).map(renderEventRow)
              )}
              <Link to="/organizer/all?type=events" className="auth-link">
                View all events
              </Link>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
