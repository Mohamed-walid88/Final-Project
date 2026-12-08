import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listClubs, listEvents } from "../api";
import "../components/ui/ui.css";
import "./student-portal.css";

function getRemainingCapacity(event) {
  if (typeof event.remainingCapacity === "number") return event.remainingCapacity;
  if (typeof event.availableSeats === "number") return event.availableSeats;
  if (typeof event.capacity === "number" && typeof event.registeredCount === "number") {
    return Math.max(0, event.capacity - event.registeredCount);
  }
  return typeof event.capacity === "number" ? event.capacity : null;
}

function formatEventDate(event) {
  const rawDate = event.date || event.startDate;
  if (!rawDate) return "Date TBA";
  const parsed = new Date(rawDate);
  const dateLabel = Number.isNaN(parsed.getTime())
    ? String(rawDate)
    : parsed.toLocaleDateString();
  const timeLabel = event.startTime ? ` • ${event.startTime}` : "";
  return `${dateLabel}${timeLabel}`;
}

export default function Events() {
  const [filters, setFilters] = useState({
    q: "",
    category: "",
    date: "",
    clubId: "",
  });
  const [appliedFilters, setAppliedFilters] = useState({
    status: "published",
    view: "upcoming",
  });
  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    listClubs()
      .then((res) => {
        const items = Array.isArray(res) ? res : res.clubs || res.data || [];
        setClubs(items);
      })
      .catch(() => {
        // Club filter remains usable even if club lookup fails
      });
  }, []);

  const fetchEvents = useCallback(async (queryParams) => {
    setLoading(true);
    setError("");
    try {
      const isPastView = queryParams.view === "past";
      const apiFilters = isPastView ? { past: "true" } : { status: "published" };
      if (queryParams.q) apiFilters.q = queryParams.q;
      if (queryParams.category) apiFilters.category = queryParams.category;
      if (queryParams.clubId) apiFilters.club = queryParams.clubId;
      if (queryParams.date) {
        apiFilters.from = queryParams.date;
        apiFilters.to = queryParams.date;
      }

      const data = await listEvents(apiFilters);
      const items = Array.isArray(data) ? data : data.events || data.data || [];
      setEvents(items);
    } catch (err) {
      setError(err.message || "Failed to load events.");
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents(appliedFilters);
  }, [appliedFilters, fetchEvents]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setAppliedFilters({
      status: "published",
      view: appliedFilters.view,
      q: filters.q.trim(),
      category: filters.category.trim(),
      date: filters.date,
      clubId: filters.clubId,
    });
  };

  const handleReset = () => {
    const empty = { q: "", category: "", date: "", clubId: "" };
    setFilters(empty);
    setAppliedFilters({ status: "published", view: appliedFilters.view });
  };

  const switchView = (view) => {
    setAppliedFilters((prev) => ({ ...prev, view }));
  };

  const isPastView = appliedFilters.view === "past";

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Events & Workshops</h1>
            <p className="portal-subtitle">
              Browse upcoming or past campus events by title, instructor, category, date, or club.
            </p>
          </div>
          <div className="actions-row">
            <Link to="/basket" className="button button--secondary btn-inline">
              Basket
            </Link>
            <Link to="/my/dashboard" className="button button--secondary btn-inline">
              My Dashboard
            </Link>
          </div>
        </header>

        <div className="actions-row" style={{ marginBottom: 16 }} role="tablist" aria-label="Event timeline">
          <button
            type="button"
            role="tab"
            aria-selected={!isPastView}
            className={`button ${!isPastView ? "button--primary" : "button--secondary"} btn-inline`}
            onClick={() => switchView("upcoming")}
          >
            Upcoming Events
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isPastView}
            className={`button ${isPastView ? "button--primary" : "button--secondary"} btn-inline`}
            onClick={() => switchView("past")}
          >
            Past Events
          </button>
        </div>

        <section className="portal-panel" aria-label="Search and filter events">
          <form onSubmit={handleSubmit}>
            <div className="filters-grid">
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="filter-q">
                  Title or Instructor
                </label>
                <input
                  id="filter-q"
                  type="text"
                  className="form-input"
                  placeholder="Search event or instructor"
                  value={filters.q}
                  onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="filter-category">
                  Category
                </label>
                <input
                  id="filter-category"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Workshop, Seminar"
                  value={filters.category}
                  onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="filter-date">
                  Date
                </label>
                <input
                  id="filter-date"
                  type="date"
                  className="form-input"
                  value={filters.date}
                  onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="filter-club">
                  Club
                </label>
                <select
                  id="filter-club"
                  className="form-input"
                  value={filters.clubId}
                  onChange={(e) => setFilters((prev) => ({ ...prev, clubId: e.target.value }))}
                >
                  <option value="">All clubs</option>
                  {clubs.map((club) => {
                    const clubId = club._id || club.id;
                    return (
                      <option key={clubId} value={clubId}>
                        {club.name}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="filters-actions">
              <button type="submit" className="button button--primary btn-inline">
                Apply Filters
              </button>
              <button
                type="button"
                className="button button--secondary btn-inline"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </form>
        </section>

        {loading && <p className="alert alert--info">Loading events...</p>}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="portal-panel empty-state">
            {isPastView
              ? "No past events matched your current filters."
              : "No published events matched your current filters."}
          </div>
        )}

        {!loading && !error && events.length > 0 && (
          <section className="events-grid" aria-label={isPastView ? "Past events" : "Published events"}>
            {events.map((event) => {
              const eventId = event._id || event.id;
              const remaining = getRemainingCapacity(event);
              const isFull = typeof remaining === "number" && remaining <= 0;
              const isUnavailable =
                event.status && event.status !== "published";

              return (
                <article key={eventId} className="event-card">
                  {event.poster ? (
                    <img
                      src={event.poster}
                      alt={event.title}
                      className="event-card__poster"
                    />
                  ) : (
                    <div className="event-card__placeholder">No Poster</div>
                  )}

                  <div className="event-card__body">
                    <div className="event-card__meta">
                      {event.category && <span className="badge">{event.category}</span>}
                      <span>{formatEventDate(event)}</span>
                    </div>

                    <h2 className="event-card__title">{event.title}</h2>
                    {event.instructorName && (
                      <p className="portal-subtitle" style={{ marginBottom: 8 }}>
                        Instructor: {event.instructorName}
                      </p>
                    )}
                    {event.description && (
                      <p className="event-card__desc">{event.description}</p>
                    )}

                    <div className="event-card__footer">
                      {isPastView || event.status === "completed" ? (
                        <span className="badge badge--success">Completed</span>
                      ) : isFull ? (
                        <span className="badge badge--full">Full</span>
                      ) : remaining !== null ? (
                        <span className="badge badge--accent">
                          {remaining} spot{remaining === 1 ? "" : "s"} left
                        </span>
                      ) : (
                        <span className="badge">Open</span>
                      )}

                      <Link
                        to={`/events/${eventId}`}
                        className="button button--primary btn-inline"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          textDecoration: "none",
                          opacity: isUnavailable ? 0.7 : 1,
                        }}
                      >
                        {isPastView ? "Details & Reviews" : "Details"}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}