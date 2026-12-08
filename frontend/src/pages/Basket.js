import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { checkoutBasket, getBasket, removeEventFromBasket } from "../api";
import { Alert } from "../components/ui";
import EmptyState from "../components/EmptyState";
import Loading from "../components/Loading";
import Pagination from "../components/Pagination";
import "../styles/ui.css";
import "../styles/student-portal.css";

function normalizeBasketItems(payload) {
  if (!payload) return [];
  if (Array.isArray(payload.events)) return payload.events;
  if (Array.isArray(payload.items)) return payload.items;
  if (payload.basket) {
    if (Array.isArray(payload.basket.events)) return payload.basket.events;
    if (Array.isArray(payload.basket.items)) return payload.basket.items;
  }
  return Array.isArray(payload) ? payload : [];
}

export default function Basket() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkoutSummary, setCheckoutSummary] = useState("");
  const [itemErrors, setItemErrors] = useState([]);
  const [busyId, setBusyId] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  const loadBasket = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getBasket();
      setItems(normalizeBasketItems(data));
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Failed to load registration basket.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadBasket();
  }, [loadBasket]);

  const filteredItems = items.filter((rawItem) => {
    const event = rawItem.event || rawItem;
    const query = search.trim().toLowerCase();
    return !query || `${event.title || ""} ${event.category || ""} ${event.location || ""}`
      .toLowerCase()
      .includes(query);
  });
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / 10));
  const visibleItems = filteredItems.slice((Math.min(page, totalPages) - 1) * 10, Math.min(page, totalPages) * 10);

  const handleRemove = async (eventId) => {
    setBusyId(eventId);
    setItemErrors([]);
    setCheckoutSummary("");
    try {
      await removeEventFromBasket(eventId);
      setItems((prev) =>
        prev.filter((item) => {
          const id = item._id || item.id || item.event?._id || item.event?.id;
          return String(id) !== String(eventId);
        })
      );
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Failed to remove item from basket.");
    } finally {
      setBusyId("");
    }
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    setError("");
    setCheckoutSummary("");
    setItemErrors([]);

    try {
      const result = await checkoutBasket();
      const failures = Array.isArray(result.failures)
        ? result.failures
        : Array.isArray(result.errors)
          ? result.errors
          : Array.isArray(result.failed)
            ? result.failed
            : [];

      const formattedErrors = failures.map((entry) => {
        if (typeof entry === "string") return entry;
        const label = entry.title || entry.eventTitle || entry.eventId || "Event";
        return `${label}: ${entry.message || entry.reason || "Could not register"}`;
      });

      setItemErrors(formattedErrors);
      setCheckoutSummary(
        result.message ||
          (() => {
            const registeredCount = Array.isArray(result.registered)
              ? result.registered.length
              : 0;
            if (formattedErrors.length > 0) {
              return `${registeredCount} event(s) registered successfully. ${formattedErrors.length} could not be registered.`;
            }
            return registeredCount > 0
              ? `${registeredCount} event(s) registered successfully.`
              : "Checkout completed successfully.";
          })()
      );

      await loadBasket();
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Checkout failed.");
      await loadBasket();
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Registration Basket</h1>
            <p className="portal-subtitle">
              Review selected events and register for available seats.
            </p>
          </div>
          <div className="actions-row">
            <Link to="/events" className="button button--secondary btn-inline">
              Browse Events
            </Link>
            <Link to="/my/dashboard" className="button button--secondary btn-inline">
              My Dashboard
            </Link>
          </div>
        </header>

        {checkoutSummary && <Alert variant="info">{checkoutSummary}</Alert>}
        {error && <Alert>{error}</Alert>}

        {itemErrors.length > 0 && (
          <div className="portal-panel" role="alert">
            <Alert>Some events could not be registered:</Alert>
            <ul className="error-list alert--error">
              {itemErrors.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="portal-panel">
          <label className="form-field" style={{ marginBottom: 0 }}>
            <span className="form-label">Search basket</span>
            <input
              type="search"
              className="form-input"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by event, category, or location"
            />
          </label>
        </div>

        <section className="portal-panel">
          {loading ? (
            <Loading message="Loading basket…" />
          ) : null}

          {!loading && filteredItems.length === 0 && (
            <EmptyState
              title={items.length === 0 ? "Your basket is empty" : "No basket events matched"}
              description={items.length > 0 ? "Try a different search." : undefined}
              actionLabel="Explore Events"
              actionTo="/events"
            />
          )}

          {!loading && filteredItems.length > 0 && (
            <>
              <div>
                {visibleItems.map((rawItem, idx) => {
                  const ev = rawItem.event || rawItem;
                  const eventId = ev._id || ev.id || rawItem.eventId || idx;
                  return (
                    <div key={eventId} className="item-row">
                      <div>
                        <h2 className="event-card__title" style={{ marginBottom: 4 }}>
                          <Link to={`/events/${eventId}`} className="auth-link">
                            {ev.title || "Untitled Event"}
                          </Link>
                        </h2>
                        <div className="event-card__meta" style={{ marginBottom: 0 }}>
                          {ev.category && <span className="badge">{ev.category}</span>}
                          {ev.date && <span>{new Date(ev.date).toLocaleDateString()}</span>}
                          {ev.location && <span>{ev.location}</span>}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="button button--secondary btn-inline"
                        disabled={busyId === eventId || checkingOut}
                        onClick={() => handleRemove(eventId)}
                      >
                        {busyId === eventId ? "Removing..." : "Remove"}
                      </button>
                    </div>
                  );
                })}
              </div>
              <Pagination
                page={Math.min(page, totalPages)}
                totalPages={totalPages}
                onPageChange={setPage}
              />

              <div className="filters-actions" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="button button--primary btn-inline"
                  disabled={checkingOut || items.length === 0}
                  onClick={handleCheckout}
                >
                  {checkingOut ? "Processing Checkout..." : `Checkout (${items.length})`}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}