import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  cancelEvent,
  checkInAttendee,
  getEvent,
  getEventRegistrations,
  getEventReviews,
  updateEvent,
} from "../api";
import "../styles/ui.css";
import "../styles/student-portal.css";
import "../styles/organizer-clubs.css";

function getStatusBadgeClass(status) {
  if (status === "published" || status === "attended") return "badge badge--success";
  if (status === "draft" || status === "registered") return "badge badge--accent";
  if (status === "cancelled") return "badge badge--full";
  return "badge";
}

export default function ManageEvent() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [counts, setCounts] = useState({ registered: 0, attended: 0, cancelled: 0 });
  const [remainingCapacity, setRemainingCapacity] = useState(0);
  const [registrations, setRegistrations] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [checkingInId, setCheckingInId] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadAll = useCallback(
    async (regStatusFilter = "") => {
      setLoading(true);
      setError("");
      try {
        const regFilters = regStatusFilter ? { status: regStatusFilter } : {};
        const [eventRes, regsRes, reviewsRes] = await Promise.all([
          getEvent(id),
          getEventRegistrations(id, regFilters),
          getEventReviews(id).catch(() => ({ reviews: [], averageRating: null, count: 0 })),
        ]);

        const evData = eventRes.event || eventRes.data || eventRes;
        setEvent(evData);
        setCounts(regsRes.counts || { registered: 0, attended: 0, cancelled: 0 });
        setRemainingCapacity(
          typeof regsRes.remainingCapacity === "number"
            ? regsRes.remainingCapacity
            : Math.max(0, (evData.capacity || 0) - (regsRes.counts?.registered || 0))
        );
        setRegistrations(Array.isArray(regsRes.registrations) ? regsRes.registrations : []);

        const revList = Array.isArray(reviewsRes.reviews) ? reviewsRes.reviews : [];
        setReviews(revList);
        setAverageRating(
          typeof reviewsRes.averageRating === "number"
            ? reviewsRes.averageRating
            : typeof eventRes.averageRating === "number"
              ? eventRes.averageRating
              : null
        );
      } catch (err) {
        if (err.status === 401) {
          navigate("/login");
          return;
        }
        setError(err.message || "Failed to load event management data.");
      } finally {
        setLoading(false);
      }
    },
    [id, navigate]
  );

  useEffect(() => {
    loadAll(statusFilter);
  }, [loadAll, statusFilter]);

  const handleCheckIn = async (registrationId) => {
    setCheckingInId(registrationId);
    setActionError("");
    setActionMessage("");
    try {
      await checkInAttendee(registrationId);
      setActionMessage("Attendee checked in successfully.");
      await loadAll(statusFilter);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Could not check in attendee.");
    } finally {
      setCheckingInId("");
    }
  };

  const handlePublish = async () => {
    setUpdatingStatus(true);
    setActionError("");
    setActionMessage("");
    try {
      await updateEvent(id, { status: "published" });
      setActionMessage("Event is now published and visible to students.");
      await loadAll(statusFilter);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Could not publish event.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleComplete = async () => {
    const confirmed = window.confirm("Mark this event as completed?");
    if (!confirmed) return;

    setUpdatingStatus(true);
    setActionError("");
    setActionMessage("");
    try {
      await updateEvent(id, { status: "completed" });
      setActionMessage("Event marked as completed.");
      await loadAll(statusFilter);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Could not mark event as completed.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCancelEvent = async () => {
    const confirmed = window.confirm(
      `Cancel "${event?.title}"? Cancelled events cannot be edited or reopened.`
    );
    if (!confirmed) return;

    setUpdatingStatus(true);
    setActionError("");
    setActionMessage("");
    try {
      await cancelEvent(id);
      setActionMessage("Event has been cancelled.");
      await loadAll(statusFilter);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Could not cancel event.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const capacity = Number(event?.capacity || 0);
  const occupiedCount = Number(counts.registered || 0);
  const capacityPct =
    capacity > 0 ? Math.min(100, Math.round((occupiedCount / capacity) * 100)) : 0;
  const canEdit = event && !["cancelled", "completed"].includes(event.status);

  return (
    <main className="portal-page">
      <div className="portal-container">
        <div style={{ marginBottom: 16 }}>
          <Link to="/organizer" className="auth-link">
            ← Back to Organizer Dashboard
          </Link>
        </div>

        {loading && <p className="alert alert--info">Loading event management...</p>}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && event && (
          <>
            <section className="portal-panel">
              <div className="section-header-row" style={{ alignItems: "flex-start" }}>
                <div>
                  <div className="event-card__meta" style={{ marginBottom: 8 }}>
                    <span className={getStatusBadgeClass(event.status)}>{event.status}</span>
                    {event.category && <span className="badge">{event.category}</span>}
                    {event.club?.name && (
                      <span className="badge badge--accent">{event.club.name}</span>
                    )}
                    {averageRating !== null && (
                      <span className="badge badge--success">
                        ★ {averageRating.toFixed(1)} / 5 ({reviews.length})
                      </span>
                    )}
                  </div>
                  <h1 className="portal-title">{event.title}</h1>
                  <div className="event-card__meta" style={{ marginBottom: 0 }}>
                    {event.date && <span>{new Date(event.date).toLocaleDateString()}</span>}
                    {event.startTime && (
                      <span>
                        {event.startTime}
                        {event.endTime ? ` - ${event.endTime}` : ""}
                      </span>
                    )}
                    {event.location && <span>{event.location}</span>}
                    {event.instructorName && <span>Instructor: {event.instructorName}</span>}
                  </div>
                </div>

                <div className="actions-row">
                  {canEdit && (
                    <Link
                      to={`/organizer/events/${id}/edit`}
                      className="button button--secondary btn-inline button--link"
                    >
                      Edit Event
                    </Link>
                  )}
                  {event.status === "draft" && (
                    <button
                      type="button"
                      className="button button--primary btn-inline"
                      disabled={updatingStatus}
                      onClick={handlePublish}
                    >
                      Publish Event
                    </button>
                  )}
                  {event.status === "published" && (
                    <button
                      type="button"
                      className="button button--secondary btn-inline"
                      disabled={updatingStatus}
                      onClick={handleComplete}
                    >
                      Mark Completed
                    </button>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      className="button button--danger btn-inline"
                      disabled={updatingStatus}
                      onClick={handleCancelEvent}
                    >
                      Cancel Event
                    </button>
                  )}
                </div>
              </div>

              <div style={{ marginTop: 20 }}>
                <div className="section-header-row" style={{ marginBottom: 4 }}>
                  <strong>Capacity Progress</strong>
                  <span className="portal-subtitle">
                    {occupiedCount} active registrations / {capacity} seats • {remainingCapacity}{" "}
                    remaining
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill${capacityPct >= 100 ? " progress-fill--full" : ""}`}
                    style={{ width: `${capacityPct}%` }}
                  />
                </div>
              </div>

              <div className="stats-grid" style={{ marginTop: 18, marginBottom: 0 }}>
                <div className="stat-card">
                  <div className="stat-card__label">Registered</div>
                  <div className="stat-card__value">{counts.registered}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Checked In (Attended)</div>
                  <div className="stat-card__value">{counts.attended}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Cancelled</div>
                  <div className="stat-card__value">{counts.cancelled}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Remaining Seats</div>
                  <div className="stat-card__value">{remainingCapacity}</div>
                </div>
              </div>

              {actionMessage && (
                <p className="alert alert--info" style={{ marginTop: 16, marginBottom: 0 }}>
                  {actionMessage}
                </p>
              )}
              {actionError && (
                <p
                  className="alert alert--error"
                  role="alert"
                  style={{ marginTop: 16, marginBottom: 0 }}
                >
                  {actionError}
                </p>
              )}
            </section>

            <section className="portal-panel" aria-label="Event registrations and check-in">
              <div className="section-header-row">
                <h2 className="event-card__title" style={{ marginBottom: 0 }}>
                  Registrations & Check-In ({registrations.length})
                </h2>

                <div className="actions-row" style={{ alignItems: "center" }}>
                  <label className="portal-subtitle" htmlFor="reg-status-filter">
                    Filter:
                  </label>
                  <select
                    id="reg-status-filter"
                    className="form-input"
                    style={{ width: 170, height: 38 }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    <option value="registered">Registered</option>
                    <option value="attended">Attended</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {registrations.length === 0 ? (
                <div className="empty-state">
                  No registrations found{statusFilter ? ` with status "${statusFilter}"` : ""}.
                </div>
              ) : (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Student ID</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Registered / Checked In</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registrations.map((reg) => {
                        const regId = reg._id || reg.id;
                        const student = reg.user || {};
                        const canCheckIn =
                          reg.status === "registered" && event.status !== "cancelled";

                        return (
                          <tr key={regId}>
                            <td>
                              <strong>{student.name || "Student"}</strong>
                            </td>
                            <td>{student.id || "—"}</td>
                            <td>{student.email || "—"}</td>
                            <td>
                              <span className={getStatusBadgeClass(reg.status)}>
                                {reg.status}
                              </span>
                            </td>
                            <td>
                              {reg.checkedInAt
                                ? `Checked in ${new Date(reg.checkedInAt).toLocaleString()}`
                                : reg.registeredAt
                                  ? new Date(reg.registeredAt).toLocaleDateString()
                                  : "—"}
                            </td>
                            <td>
                              {canCheckIn ? (
                                <button
                                  type="button"
                                  className="button button--primary btn-inline"
                                  style={{ minHeight: 36, fontSize: 13 }}
                                  disabled={checkingInId === regId}
                                  onClick={() => handleCheckIn(regId)}
                                >
                                  {checkingInId === regId ? "Checking in..." : "Check In"}
                                </button>
                              ) : reg.status === "attended" ? (
                                <span className="badge badge--success">Checked In</span>
                              ) : (
                                <span className="portal-subtitle">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="portal-panel" aria-label="Event reviews">
              <div className="section-header-row">
                <h2 className="event-card__title" style={{ marginBottom: 0 }}>
                  Attendee Reviews ({reviews.length})
                  {averageRating !== null
                    ? ` • Average ${averageRating.toFixed(1)} / 5`
                    : ""}
                </h2>
              </div>

              {reviews.length === 0 ? (
                <p className="portal-subtitle">
                  {event.status === "draft"
                    ? "Reviews will appear here after the event is published and attendees check in."
                    : "No reviews submitted for this event yet."}
                </p>
              ) : (
                reviews.map((rev, idx) => (
                  <article key={rev._id || rev.id || idx} className="review-card">
                    <div className="event-card__meta">
                      <strong>{rev.user?.name || "Student"}</strong>
                      <span className="badge badge--accent">{rev.rating} / 5</span>
                      {rev.createdAt && (
                        <span>{new Date(rev.createdAt).toLocaleDateString()}</span>
                      )}
                    </div>
                    {rev.comment && (
                      <p className="event-card__desc" style={{ margin: 0 }}>
                        {rev.comment}
                      </p>
                    )}
                  </article>
                ))
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
