import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createEventReview, getEvent } from "../api";
import "../components/ui/ui.css";
import "./student-portal.css";

export default function EventReview() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [eventTitle, setEventTitle] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    getEvent(id)
      .then((res) => {
        const ev = res.event || res.data || res;
        if (ev?.title) setEventTitle(ev.title);
      })
      .catch(() => {});
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await createEventReview(id, {
        rating: Number(rating),
        comment: comment.trim(),
      });
      setSuccess("Your review has been submitted.");
      setTimeout(() => navigate(`/events/${id}`), 900);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Could not submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="portal-page">
      <div className="portal-container" style={{ maxWidth: 640 }}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/my/history" className="auth-link">
            Back to Attendance History
          </Link>
        </div>

        <section className="portal-panel">
          <h1 className="portal-title">Review Event</h1>
          <p className="portal-subtitle" style={{ marginBottom: 20 }}>
            {eventTitle ? `Event: ${eventTitle}` : `Event ID: ${id}`}
          </p>

          {success && <p className="alert alert--info">{success}</p>}
          {error && (
            <p className="alert alert--error" role="alert">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label className="form-label" htmlFor="review-rating">
                Rating (1 to 5)
              </label>
              <select
                id="review-rating"
                className="form-input"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                <option value={5}>5 - Excellent</option>
                <option value={4}>4 - Very Good</option>
                <option value={3}>3 - Good</option>
                <option value={2}>2 - Fair</option>
                <option value={1}>1 - Poor</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="review-comment">
                Comment
              </label>
              <textarea
                id="review-comment"
                rows={4}
                className="form-input"
                style={{ height: "auto", padding: "12px 14px" }}
                placeholder="Share your feedback about the session..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="button button--primary"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}