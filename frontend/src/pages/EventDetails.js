import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addEventToBasket,
  getEvent,
  getEventReviews,
  isLoggedIn,
  registerForEvent,
} from "../api";
import { Alert } from "../components/ui";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import "../styles/ui.css";
import "../styles/student-portal.css";

function getRemaining(event) {
  if (!event) return null;
  if (typeof event.remainingCapacity === "number") return event.remainingCapacity;
  if (typeof event.availableSeats === "number") return event.availableSeats;
  if (typeof event.capacity === "number" && typeof event.registeredCount === "number") {
    return Math.max(0, event.capacity - event.registeredCount);
  }
  return typeof event.capacity === "number" ? event.capacity : null;
}

export default function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [eventRes, reviewsRes] = await Promise.all([
        getEvent(id),
        getEventReviews(id).catch(() => ({ reviews: [] })),
      ]);

      const eventData = eventRes.event || eventRes.data || eventRes;
      if (typeof eventRes.registeredCount === "number") {
        eventData.registeredCount = eventRes.registeredCount;
      }
      if (typeof eventRes.remainingCapacity === "number") {
        eventData.remainingCapacity = eventRes.remainingCapacity;
      }
      if (typeof eventRes.myRegistrationStatus !== "undefined") {
        eventData.myRegistrationStatus = eventRes.myRegistrationStatus;
      }
      const reviewList = Array.isArray(reviewsRes)
        ? reviewsRes
        : reviewsRes.reviews || reviewsRes.data || [];

      setEvent(eventData);
      setReviews(reviewList);

      if (typeof eventData.averageRating === "number") {
        setAverageRating(eventData.averageRating.toFixed(1));
      } else if (typeof reviewsRes.averageRating === "number") {
        setAverageRating(reviewsRes.averageRating.toFixed(1));
      } else if (reviewList.length > 0) {
        const sum = reviewList.reduce((acc, item) => acc + Number(item.rating || 0), 0);
        setAverageRating((sum / reviewList.length).toFixed(1));
      } else {
        setAverageRating(null);
      }
    } catch (err) {
      setError(err.message || "Failed to load event details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const ensureAuth = () => {
    if (!isLoggedIn()) {
      navigate("/login");
      return false;
    }
    return true;
  };

  const handleDirectRegister = async () => {
    if (!ensureAuth()) return;
    setSubmitting(true);
    setActionError("");
    setActionMessage("");
    try {
      await registerForEvent(id);
      setActionMessage("You are registered for this event.");
      await loadDetails();
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Could not complete registration.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToBasket = async () => {
    if (!ensureAuth()) return;
    setSubmitting(true);
    setActionError("");
    setActionMessage("");
    try {
      await addEventToBasket(id);
      setActionMessage("Event added to your registration basket.");
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Could not add event to basket.");
    } finally {
      setSubmitting(false);
    }
  };

  const remaining = getRemaining(event);
  const isFull = typeof remaining === "number" && remaining <= 0;
  const isUnavailable = event ? event.status && event.status !== "published" : true;
  const actionsDisabled = submitting || isFull || isUnavailable;

  return (
    <main className="portal-page">
      <div className="portal-container">
        <div style={{ marginBottom: 16 }}>
          <Link to="/events" className="auth-link">
            Back to Events
          </Link>
        </div>

        {loading ? (
          <Loading message="Loading event details…" />
        ) : error ? (
          <ErrorState title="Failed to load event" message={error} onRetry={loadDetails} />
        ) : null}

        {!loading && !error && event && (
          <>
            <section className="portal-panel">
              {event.poster && (
                <img
                  src={event.poster}
                  alt={event.title}
                  className="event-card__poster"
                  style={{ height: 260, borderRadius: 8, marginBottom: 20 }}
                />
              )}

              <div className="event-card__meta">
                {event.category && <span className="badge">{event.category}</span>}
                {event.status && <span className="badge">{event.status}</span>}
                {isFull ? (
                  <span className="badge badge--full">Full</span>
                ) : remaining !== null ? (
                  <span className="badge badge--accent">
                    Remaining capacity: {remaining}
                    {typeof event.capacity === "number" ? ` / ${event.capacity}` : ""}
                  </span>
                ) : null}
                {averageRating !== null && (
                  <span className="badge badge--success">Rating: {averageRating} / 5</span>
                )}
              </div>

              <h1 className="portal-title">{event.title}</h1>
              {event.description && (
                <p className="event-card__desc" style={{ marginTop: 12 }}>
                  {event.description}
                </p>
              )}

              <div className="filters-grid" style={{ marginTop: 16, marginBottom: 20 }}>
                <div>
                  <strong>Date:</strong>{" "}
                  {event.date ? new Date(event.date).toLocaleDateString() : "TBA"}
                </div>
                <div>
                  <strong>Time:</strong> {event.startTime || "TBA"}
                  {event.endTime ? ` - ${event.endTime}` : ""}
                </div>
                <div>
                  <strong>Location:</strong> {event.location || "TBA"}
                </div>
                <div>
                  <strong>Instructor:</strong> {event.instructorName || "TBA"}
                </div>
              </div>

              {actionMessage && <Alert variant="info">{actionMessage}</Alert>}
              {actionError && <Alert>{actionError}</Alert>}

              <div className="actions-row">
                <button
                  type="button"
                  className="button button--primary btn-inline"
                  disabled={actionsDisabled}
                  onClick={handleDirectRegister}
                >
                  {isFull ? "Event Full" : "Register Directly"}
                </button>
                <button
                  type="button"
                  className="button button--secondary btn-inline"
                  disabled={actionsDisabled}
                  onClick={handleAddToBasket}
                >
                  Add to Basket
                </button>
                <Link to="/basket" className="button button--secondary btn-inline">
                  Go to Basket
                </Link>
              </div>
            </section>

            <section className="portal-panel" aria-label="Event reviews">
              <h2 className="event-card__title">
                Reviews ({reviews.length})
                {averageRating !== null ? ` • Average ${averageRating} / 5` : ""}
              </h2>

              {reviews.length === 0 ? (
                <p className="portal-subtitle">No reviews submitted for this event yet.</p>
              ) : (
                reviews.map((rev, idx) => (
                  <article key={rev._id || rev.id || idx} className="review-card">
                    <div className="event-card__meta">
                      <strong>{rev.user?.name || rev.reviewerName || "Student"}</strong>
                      <span className="badge badge--accent">{rev.rating} / 5</span>
                    </div>
                    {rev.comment && <p className="event-card__desc" style={{ margin: 0 }}>{rev.comment}</p>}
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