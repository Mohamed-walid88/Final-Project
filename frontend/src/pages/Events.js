import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { listClubs, listEvents } from "../api";
import { Button } from "../components/ui";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import Loading from "../components/Loading";
import Pagination from "../components/Pagination";
import "../styles/ui.css";
import "../styles/student-portal.css";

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
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || searchParams.get("search") || "";
  const [filters, setFilters] = useState({
    q: initialQuery,
    category: "",
    date: "",
    clubId: "",
  });
  const [appliedFilters, setAppliedFilters] = useState({
    status: "published",
    q: initialQuery,
  });
  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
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

  const fetchEvents = useCallback(async (queryParams, requestedPage = 1) => {
    setLoading(true);
    setError("");
    try {
      const apiFilters = { status: "published" };
      apiFilters.page = requestedPage;
      apiFilters.limit = 6;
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
      setTotal(Number.isFinite(data.total) ? data.total : items.length);
    } catch (err) {
      setError(err.message || "Failed to load events.");
      setEvents([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents(appliedFilters, page);
  }, [appliedFilters, fetchEvents, page]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedFilters({
      status: "published",
      q: filters.q.trim(),
      category: filters.category.trim(),
      date: filters.date,
      clubId: filters.clubId,
    });
  };

  const handleReset = () => {
    const empty = { q: "", category: "", date: "", clubId: "" };
    setFilters(empty);
    setPage(1);
    setAppliedFilters({ status: "published" });
  };

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Events & Workshops</h1>
            <p className="portal-subtitle">
              Browse published campus events by title, instructor, category, date, or club.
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

        <section className="portal-panel" aria-label="Search and filter events">
          <form onSubmit={handleSubmit}>
            <div className="filters-grid">
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="filter-q">
                  Search Events or Clubs
                </label>
                <input
                  id="filter-q"
                  type="text"
                  className="form-input"
                  placeholder="Search title, instructor, category, or club"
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
              <Button type="submit" className="btn-inline">Apply Filters</Button>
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

        {loading ? (
          <Loading message="Loading events…" />
        ) : error ? (
          <ErrorState message={error} onRetry={() => fetchEvents(appliedFilters, page)} />
        ) : null}

        {!loading && !error && events.length === 0 && (
          <EmptyState
            title="No published events matched your current filters"
            description="Try adjusting or clearing the filters."
          />
        )}

        {!loading && !error && events.length > 0 && (
          <section className="events-grid" aria-label="Published events">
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
                      {isFull ? (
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
                        Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
        {!loading && !error && events.length > 0 && (
          <Pagination
            page={page}
            totalPages={Math.max(1, Math.ceil(total / 6))}
            onPageChange={setPage}
          />
        )}
      </div>
    </main>
  );
}