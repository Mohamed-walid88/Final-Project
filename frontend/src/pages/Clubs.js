import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProfile, isLoggedIn, listClubs } from "../api";
import Pagination from "../components/Pagination";
import "../styles/ui.css";
import "../styles/student-portal.css";
import "../styles/organizer-clubs.css";

function extractClubs(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  return payload.clubs || payload.data || [];
}

function getMemberCount(club) {
  if (typeof club.memberCount === "number") return club.memberCount;
  if (typeof club.membersCount === "number") return club.membersCount;
  if (typeof club.activeMemberCount === "number") return club.activeMemberCount;
  if (Array.isArray(club.members)) return club.members.length;
  return null;
}

function getInitials(name) {
  if (!name) return "CL";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export default function Clubs() {
  const [filters, setFilters] = useState({ q: "", category: "" });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [clubs, setClubs] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isOrganizer, setIsOrganizer] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) return;
    getProfile()
      .then((user) => {
        if (user?.role === "organizer" || user?.role === "admin") {
          setIsOrganizer(true);
        }
      })
      .catch(() => {});
  }, []);

  const fetchClubs = useCallback(async (queryParams) => {
    setLoading(true);
    setError("");
    try {
      const apiParams = {};
      if (queryParams.q) apiParams.q = queryParams.q;
      if (queryParams.category) apiParams.category = queryParams.category;

      const res = await listClubs(apiParams);
      const list = extractClubs(res).filter((club) => club.isActive !== false);

      // Client-side fallback in case backend ignores q or category query params
      const filtered = list.filter((club) => {
        const q = (queryParams.q || "").toLowerCase();
        const cat = (queryParams.category || "").toLowerCase();
        const matchesQ =
          !q ||
          (club.name || "").toLowerCase().includes(q) ||
          (club.description || "").toLowerCase().includes(q) ||
          (club.category || "").toLowerCase().includes(q);
        const matchesCat =
          !cat || (club.category || "").toLowerCase().includes(cat);
        return matchesQ && matchesCat;
      });

      setClubs(filtered);
    } catch (err) {
      setError(err.message || "Failed to load clubs.");
      setClubs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClubs(appliedFilters);
  }, [appliedFilters, fetchClubs]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedFilters({
      q: filters.q.trim(),
      category: filters.category.trim(),
    });
  };

  const handleReset = () => {
    setFilters({ q: "", category: "" });
    setPage(1);
    setAppliedFilters({});
  };

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Student Clubs Directory</h1>
            <p className="portal-subtitle">
              Discover active campus clubs, connect with communities, and join activities.
            </p>
          </div>
          <div className="actions-row">
            <Link to="/events" className="button button--secondary btn-inline button--link">
              Browse Events
            </Link>
            <Link to="/my/dashboard" className="button button--secondary btn-inline button--link">
              My Dashboard
            </Link>
            {isOrganizer && (
              <Link to="/organizer" className="button button--primary btn-inline button--link">
                Organizer Dashboard
              </Link>
            )}
          </div>
        </header>

        <section className="portal-panel" aria-label="Search and filter clubs">
          <form onSubmit={handleSubmit}>
            <div className="filters-grid">
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="club-filter-q">
                  Search Clubs
                </label>
                <input
                  id="club-filter-q"
                  type="text"
                  className="form-input"
                  placeholder="Search by club name or keyword"
                  value={filters.q}
                  onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="club-filter-category">
                  Category
                </label>
                <input
                  id="club-filter-category"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Tech, Sports, Arts"
                  value={filters.category}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, category: e.target.value }))
                  }
                />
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

        {loading && <p className="alert alert--info">Loading clubs...</p>}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && clubs.length === 0 && (
          <div className="portal-panel empty-state">
            No active clubs matched your search criteria.
          </div>
        )}

        {!loading && !error && clubs.length > 0 && (
          <section className="events-grid" aria-label="Active clubs">
            {clubs.slice((page - 1) * 6, page * 6).map((club) => {
              const clubId = club._id || club.id;
              const memberCount = getMemberCount(club);

              return (
                <article key={clubId} className="event-card">
                  <div className="event-card__body">
                    <div className="club-card__header">
                      {club.logo ? (
                        <img src={club.logo} alt={club.name} className="club-logo" />
                      ) : (
                        <div className="club-logo-placeholder">
                          {getInitials(club.name)}
                        </div>
                      )}
                      <div>
                        <h2 className="event-card__title" style={{ marginBottom: 4 }}>
                          {club.name}
                        </h2>
                        {club.category && <span className="badge">{club.category}</span>}
                      </div>
                    </div>

                    {club.description && (
                      <p className="event-card__desc">{club.description}</p>
                    )}

                    <div className="event-card__footer">
                      {memberCount !== null ? (
                        <span className="badge badge--accent">
                          {memberCount} member{memberCount === 1 ? "" : "s"}
                        </span>
                      ) : (
                        <span className="badge badge--success">Active Club</span>
                      )}

                      <Link
                        to={`/clubs/${clubId}`}
                        className="button button--primary btn-inline button--link"
                      >
                        View Club
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
        {!loading && !error && clubs.length > 0 && (
          <Pagination
            page={page}
            totalPages={Math.max(1, Math.ceil(clubs.length / 6))}
            onPageChange={setPage}
          />
        )}
      </div>
    </main>
  );
}
