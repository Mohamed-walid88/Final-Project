import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  getManagedClubs,
  getMyClubs,
  getMyRegistrations,
  getOrganizerDashboard,
  getProfile,
} from "../api";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import Loading from "../components/Loading";
import Pagination from "../components/Pagination";
import "../styles/ui.css";
import "../styles/student-portal.css";
import "../styles/organizer-clubs.css";

function extractList(payload, keys) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

export default function AllItems({ audience }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const type = searchParams.get("type") === "clubs" ? "clubs" : "events";
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (audience === "organizer") {
        const [user, dashboard, clubsResponse] = await Promise.all([
          getProfile(),
          getOrganizerDashboard(),
          getManagedClubs(),
        ]);
        if (type === "clubs") {
          const clubs = extractList(clubsResponse, ["clubs", "data"]);
          const userId = user?._id || user?.id;
          setItems(user?.role === "admin"
            ? clubs
            : clubs.filter((club) => {
                const ownerId = club.organizer?._id || club.organizer?.id || club.organizer;
                return ownerId && String(ownerId) === String(userId);
              }));
        } else {
          setItems([
            ...extractList(dashboard, ["upcoming"]),
            ...extractList(dashboard, ["past"]),
          ]);
        }
      } else if (type === "clubs") {
        const response = await getMyClubs();
        setItems(extractList(response, ["clubs", "memberships", "data"]).map(
          (entry) => entry.club || entry
        ));
      } else {
        const response = await getMyRegistrations();
        const registrations = extractList(response, ["registrations", "data"])
          .filter((registration) => !registration.status || registration.status === "registered");
        setItems(registrations.map((registration) => ({
          ...(registration.event || registration),
          registrationStatus: registration.status || "registered",
        })));
      }
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || `Failed to load ${type}.`);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [audience, navigate, type]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    setPage(1);
    setSearch("");
  }, [type]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter((item) => {
      const text = [
        item.name,
        item.title,
        item.description,
        item.category,
        item.location,
        item.status,
        item.club?.name,
      ].filter(Boolean).join(" ").toLowerCase();
      return text.includes(query);
    });
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / 10));
  const currentPage = Math.min(page, totalPages);
  const visibleItems = filteredItems.slice((currentPage - 1) * 10, currentPage * 10);
  const isOrganizer = audience === "organizer";
  const title = type === "clubs" ? "Clubs" : "Events";
  const backPath = isOrganizer ? "/organizer" : "/my/dashboard";

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">All {title}</h1>
            <p className="portal-subtitle">
              {isOrganizer
                ? `Browse and search all ${type} you manage.`
                : `Browse and search all your ${type === "clubs" ? "joined clubs" : "upcoming registrations"}.`}
            </p>
          </div>
          <Link to={backPath} className="button button--secondary btn-inline">
            Back to Dashboard
          </Link>
        </header>

        <section className="portal-panel" aria-label={`Search ${title.toLowerCase()}`}>
          <label className="form-field" style={{ marginBottom: 0 }}>
            <span className="form-label">Search {title}</span>
            <input
              type="search"
              className="form-input"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={`Search ${title.toLowerCase()} by name, title, or category`}
            />
          </label>
        </section>

        {loading ? (
          <Loading message={`Loading ${title.toLowerCase()}…`} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadItems} />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title={`No ${title.toLowerCase()} found`}
            description="Try changing your search or return to your dashboard."
          />
        ) : (
          <>
            <section className="portal-panel" aria-label={`All ${title.toLowerCase()}`}>
              {visibleItems.map((item, index) => {
                const id = item._id || item.id || index;
                const isClub = type === "clubs";
                const detailPath = isOrganizer
                  ? `/organizer/${isClub ? "clubs" : "events"}/${id}`
                  : `/${isClub ? "clubs" : "events"}/${id}`;
                const name = isClub ? item.name : item.title;
                return (
                  <div key={id} className="item-row">
                    <div>
                      <h2 className="event-card__title" style={{ marginBottom: 4, fontSize: 17 }}>
                        <Link to={detailPath} className="auth-link">
                          {name || (isClub ? "Club" : "Event")}
                        </Link>
                      </h2>
                      <div className="event-card__meta" style={{ marginBottom: 0 }}>
                        {item.category && <span className="badge">{item.category}</span>}
                        {item.status && <span className="badge badge--accent">{item.status}</span>}
                        {item.date && <span>{new Date(item.date).toLocaleDateString()}</span>}
                        {item.location && <span>{item.location}</span>}
                      </div>
                    </div>
                    <Link to={detailPath} className="auth-link">
                      View {isClub ? "club" : "event"}
                    </Link>
                  </div>
                );
              })}
            </section>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </main>
  );
}
