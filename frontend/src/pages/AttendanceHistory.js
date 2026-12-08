import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getMyAttendanceHistory } from "../api";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import Loading from "../components/Loading";
import Pagination from "../components/Pagination";
import "../styles/ui.css";
import "../styles/student-portal.css";

export default function AttendanceHistory() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getMyAttendanceHistory();
      const items = Array.isArray(data)
        ? data
        : data.attendance || data.registrations || data.data || [];
      setRecords(items);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Failed to load attendance history.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filteredRecords = records.filter((entry) => {
    const event = entry.event || entry;
    const query = search.trim().toLowerCase();
    return !query || `${event.title || ""} ${entry.status || ""}`.toLowerCase().includes(query);
  });
  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / 10));
  const visibleRecords = filteredRecords.slice((Math.min(page, totalPages) - 1) * 10, Math.min(page, totalPages) * 10);

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Attendance History</h1>
            <p className="portal-subtitle">
              Events you have attended and eligible post-attendance reviews.
            </p>
          </div>
          <div className="actions-row">
            <Link to="/my/dashboard" className="button button--secondary btn-inline">
              My Dashboard
            </Link>
            <Link to="/events" className="button button--secondary btn-inline">
              Browse Events
            </Link>
          </div>
        </header>

        <div className="portal-panel">
          <label className="form-field" style={{ marginBottom: 0 }}>
            <span className="form-label">Search attendance history</span>
            <input
              type="search"
              className="form-input"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by event or status"
            />
          </label>
        </div>

        {loading ? (
          <Loading message="Loading attendance history…" />
        ) : error ? (
          <ErrorState message={error} onRetry={loadHistory} />
        ) : null}

        {!loading && !error && (
          <section className="portal-panel">
            {records.length === 0 ? (
              <EmptyState title="No attended events found yet." />
            ) : (
              visibleRecords.map((entry, idx) => {
                const ev = entry.event || entry;
                const eventId = ev._id || ev.id || entry.eventId || idx;
                const isAttended =
                  !entry.status || entry.status === "attended";
                const alreadyReviewed = Boolean(
                  entry.hasReviewed || entry.reviewed || entry.review
                );

                return (
                  <div key={entry._id || entry.id || eventId} className="item-row">
                    <div>
                      <h2 className="event-card__title" style={{ marginBottom: 4, fontSize: 17 }}>
                        <Link to={`/events/${eventId}`} className="auth-link">
                          {ev.title || "Event"}
                        </Link>
                      </h2>
                      <div className="event-card__meta" style={{ marginBottom: 0 }}>
                        <span className="badge badge--success">
                          {entry.status || "attended"}
                        </span>
                        {entry.checkedInAt && (
                          <span>
                            Checked in: {new Date(entry.checkedInAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      {alreadyReviewed ? (
                        <span className="badge">Reviewed</span>
                      ) : isAttended ? (
                        <Link
                          to={`/events/${eventId}/review`}
                          className="button button--primary btn-inline"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            textDecoration: "none",
                          }}
                        >
                          Leave Review
                        </Link>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}
        {!loading && !error && filteredRecords.length > 0 && (
          <Pagination
            page={Math.min(page, totalPages)}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )}
      </div>
    </main>
  );
}