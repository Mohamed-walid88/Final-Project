import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  getClub,
  getMyClubs,
  getProfile,
  isLoggedIn,
  joinClub,
  leaveClub,
  listEvents,
} from "../api";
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

export default function ClubDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [club, setClub] = useState(null);
  const [memberCount, setMemberCount] = useState(null);
  const [isMember, setIsMember] = useState(false);
  const [events, setEvents] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const loadClubDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const loggedIn = isLoggedIn();
      const [clubRes, eventsRes, myClubsRes, userRes] = await Promise.all([
        getClub(id),
        listEvents({ club: id }).catch(() => ({ events: [] })),
        loggedIn ? getMyClubs().catch(() => null) : Promise.resolve(null),
        loggedIn ? getProfile().catch(() => null) : Promise.resolve(null),
      ]);

      const clubData = clubRes.club || clubRes.data || clubRes;
      setClub(clubData);
      setCurrentUser(userRes);

      const count =
        typeof clubRes.memberCount === "number"
          ? clubRes.memberCount
          : typeof clubRes.membersCount === "number"
            ? clubRes.membersCount
            : typeof clubData.memberCount === "number"
              ? clubData.memberCount
              : typeof clubData.membersCount === "number"
                ? clubData.membersCount
                : null;
      setMemberCount(count);

      // Determine membership from getClub payload or fallback to getMyClubs
      if (typeof clubRes.isMember === "boolean") {
        setIsMember(clubRes.isMember);
      } else if (typeof clubData.isMember === "boolean") {
        setIsMember(clubData.isMember);
      } else if (clubRes.membershipStatus) {
        setIsMember(clubRes.membershipStatus === "active");
      } else if (myClubsRes) {
        const myClubs = extractList(myClubsRes, ["clubs", "memberships", "data"]);
        const found = myClubs.some((entry) => {
          const entryClub = entry.club || entry;
          const entryId = entryClub._id || entryClub.id || entry.clubId;
          const isActive = !entry.status || entry.status === "active";
          return String(entryId) === String(id) && isActive;
        });
        setIsMember(found);
      } else {
        setIsMember(false);
      }

      const clubEvents = Array.isArray(clubRes.upcomingEvents)
        ? clubRes.upcomingEvents
        : extractList(eventsRes, ["events", "data"]);
      setEvents(clubEvents);
    } catch (err) {
      setError(err.message || "Failed to load club details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadClubDetails();
  }, [loadClubDetails]);

  const handleMembershipToggle = async () => {
    if (!isLoggedIn()) {
      navigate("/login");
      return;
    }

    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      if (isMember) {
        await leaveClub(id);
        setActionMessage("You have left this club.");
      } else {
        await joinClub(id);
        setActionMessage("You have joined this club.");
      }
      await loadClubDetails();
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Could not update your club membership.");
    } finally {
      setBusy(false);
    }
  };

  const organizerId = club?.organizer?._id || club?.organizer?.id || club?.organizer;
  const currentUserId = currentUser?._id || currentUser?.id;
  const canManage =
    currentUser &&
    (currentUser.role === "admin" ||
      (currentUser.role === "organizer" &&
        organizerId &&
        String(organizerId) === String(currentUserId)));

  return (
    <main className="portal-page">
      <div className="portal-container">
        <div style={{ marginBottom: 16 }}>
          <Link to="/clubs" className="auth-link">
            ← Back to Clubs Directory
          </Link>
        </div>

        {loading && <p className="alert alert--info">Loading club details...</p>}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && club && (
          <>
            <section className="portal-panel">
              <div className="section-header-row" style={{ alignItems: "flex-start" }}>
                <div className="club-card__header" style={{ marginBottom: 0 }}>
                  {club.logo ? (
                    <img
                      src={club.logo}
                      alt={club.name}
                      className="club-logo club-logo--lg"
                    />
                  ) : (
                    <div className="club-logo-placeholder club-logo-placeholder--lg">
                      {getInitials(club.name)}
                    </div>
                  )}

                  <div>
                    <h1 className="portal-title" style={{ marginBottom: 8 }}>
                      {club.name}
                    </h1>
                    <div className="event-card__meta" style={{ marginBottom: 0 }}>
                      {club.category && <span className="badge">{club.category}</span>}
                      {memberCount !== null && (
                        <span className="badge badge--accent">
                          {memberCount} member{memberCount === 1 ? "" : "s"}
                        </span>
                      )}
                      {club.isActive === false ? (
                        <span className="badge badge--full">Inactive</span>
                      ) : (
                        <span className="badge badge--success">Active</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="actions-row">
                  {club.isActive !== false && (
                    <button
                      type="button"
                      className={`button ${
                        isMember ? "button--secondary" : "button--primary"
                      } btn-inline`}
                      disabled={busy}
                      onClick={handleMembershipToggle}
                    >
                      {busy
                        ? isMember
                          ? "Leaving..."
                          : "Joining..."
                        : isMember
                          ? "Leave Club"
                          : "Join Club"}
                    </button>
                  )}

                  {canManage && (
                    <Link
                      to={`/organizer/clubs/${id}`}
                      className="button button--secondary btn-inline button--link"
                    >
                      Manage Club
                    </Link>
                  )}
                </div>
              </div>

              {club.description && (
                <p className="event-card__desc" style={{ marginTop: 18 }}>
                  {club.description}
                </p>
              )}

              <div className="event-card__meta" style={{ marginTop: 12, marginBottom: 0 }}>
                <span>
                  <strong>Organizer:</strong>{" "}
                  {club.organizer?.name || club.organizerName || "Campus Organizer"}
                </span>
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

            <section className="portal-panel" aria-label="Upcoming club events">
              <div className="section-header-row">
                <h2 className="event-card__title" style={{ marginBottom: 0 }}>
                  Upcoming Events ({events.length})
                </h2>
                <Link to="/events" className="auth-link">
                  Browse all events
                </Link>
              </div>

              {events.length === 0 ? (
                <p className="portal-subtitle">
                  This club has no upcoming published events right now.
                </p>
              ) : (
                events.map((ev) => {
                  const eventId = ev._id || ev.id;
                  const remaining =
                    typeof ev.remainingCapacity === "number"
                      ? ev.remainingCapacity
                      : typeof ev.capacity === "number" &&
                          typeof ev.registeredCount === "number"
                        ? Math.max(0, ev.capacity - ev.registeredCount)
                        : null;

                  return (
                    <div key={eventId} className="item-row">
                      <div>
                        <h3 className="event-card__title" style={{ fontSize: 16, marginBottom: 4 }}>
                          <Link to={`/events/${eventId}`} className="auth-link">
                            {ev.title}
                          </Link>
                        </h3>
                        <div className="event-card__meta" style={{ marginBottom: 0 }}>
                          {ev.category && <span className="badge">{ev.category}</span>}
                          {ev.date && (
                            <span>
                              {new Date(ev.date).toLocaleDateString()}
                              {ev.startTime ? ` • ${ev.startTime}` : ""}
                            </span>
                          )}
                          {ev.location && <span>{ev.location}</span>}
                          {remaining !== null && (
                            <span
                              className={`badge ${
                                remaining <= 0 ? "badge--full" : "badge--accent"
                              }`}
                            >
                              {remaining <= 0 ? "Full" : `${remaining} spots left`}
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        to={`/events/${eventId}`}
                        className="button button--primary btn-inline button--link"
                      >
                        Event Details
                      </Link>
                    </div>
                  );
                })
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
