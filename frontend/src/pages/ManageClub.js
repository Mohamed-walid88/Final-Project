import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deactivateClub,
  getClub,
  getClubMembers,
  getOrganizerDashboard,
  removeClubMember,
  updateClub,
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

export default function ManageClub() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [club, setClub] = useState(null);
  const [members, setMembers] = useState([]);
  const [clubEvents, setClubEvents] = useState([]);
  const [memberSearch, setMemberSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [removingUserId, setRemovingUserId] = useState("");
  const [deactivating, setDeactivating] = useState(false);

  const loadClubManagement = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [clubRes, membersRes, dashRes] = await Promise.all([
        getClub(id),
        getClubMembers(id).catch(() => ({ memberships: [] })),
        getOrganizerDashboard().catch(() => ({ upcoming: [], past: [] })),
      ]);

      const clubData = clubRes.club || clubRes.data || clubRes;
      setClub(clubData);

      const memberList = extractList(membersRes, [
        "memberships",
        "members",
        "data",
      ]).filter((m) => !m.status || m.status === "active");
      setMembers(memberList);

      const allOrgEvents = [
        ...(Array.isArray(dashRes.upcoming) ? dashRes.upcoming : []),
        ...(Array.isArray(dashRes.past) ? dashRes.past : []),
      ];
      const filteredEvents = allOrgEvents.filter((ev) => {
        const evClubId = ev.club?._id || ev.club?.id || ev.club;
        return evClubId && String(evClubId) === String(id);
      });
      setClubEvents(filteredEvents);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Failed to load club management details.");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadClubManagement();
  }, [loadClubManagement]);

  const handleRemoveMember = async (member) => {
    const user = member.user || member;
    const userId = user._id || user.id || member.userId;
    if (!userId) return;

    const confirmed = window.confirm(
      `Remove ${user.name || "this member"} from ${club?.name || "this club"}?`
    );
    if (!confirmed) return;

    setRemovingUserId(userId);
    setActionError("");
    setActionMessage("");
    try {
      await removeClubMember(id, userId);
      setMembers((prev) =>
        prev.filter((m) => {
          const u = m.user || m;
          const uid = u._id || u.id || m.userId;
          return String(uid) !== String(userId);
        })
      );
      setActionMessage(`${user.name || "Member"} has been removed from the club.`);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Could not remove member.");
    } finally {
      setRemovingUserId("");
    }
  };

  const handleDeactivateClub = async () => {
    const confirmed = window.confirm(
      `Deactivate "${club?.name}"? It will no longer appear in the public directory.`
    );
    if (!confirmed) return;

    setDeactivating(true);
    setActionError("");
    setActionMessage("");
    try {
      await deactivateClub(id);
      setActionMessage("Club has been deactivated.");
      await loadClubManagement();
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Failed to deactivate club.");
    } finally {
      setDeactivating(false);
    }
  };

  const handleReactivateClub = async () => {
    setDeactivating(true);
    setActionError("");
    setActionMessage("");
    try {
      await updateClub(id, { isActive: true });
      setActionMessage("Club has been reactivated.");
      await loadClubManagement();
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setActionError(err.message || "Failed to reactivate club.");
    } finally {
      setDeactivating(false);
    }
  };

  const visibleMembers = members.filter((entry) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    const u = entry.user || entry;
    return (
      (u.name || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      String(u.id || u.studentId || "").toLowerCase().includes(q)
    );
  });

  return (
    <main className="portal-page">
      <div className="portal-container">
        <div style={{ marginBottom: 16 }}>
          <Link to="/organizer" className="auth-link">
            ← Back to Organizer Dashboard
          </Link>
        </div>

        {loading && <p className="alert alert--info">Loading club management...</p>}
        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && club && (
          <>
            <section className="portal-panel">
              <div className="section-header-row" style={{ alignItems: "flex-start" }}>
                <div>
                  <div className="event-card__meta" style={{ marginBottom: 8 }}>
                    {club.category && <span className="badge">{club.category}</span>}
                    <span
                      className={`badge ${
                        club.isActive === false ? "badge--full" : "badge--success"
                      }`}
                    >
                      {club.isActive === false ? "Inactive" : "Active"}
                    </span>
                    <span className="badge badge--accent">
                      {members.length} active member{members.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <h1 className="portal-title">{club.name}</h1>
                  {club.description && (
                    <p className="event-card__desc" style={{ marginBottom: 0 }}>
                      {club.description}
                    </p>
                  )}
                </div>

                <div className="actions-row">
                  <Link
                    to={`/organizer/clubs/${id}/edit`}
                    className="button button--primary btn-inline button--link"
                  >
                    Edit Club
                  </Link>
                  <Link
                    to={`/clubs/${id}`}
                    className="button button--secondary btn-inline button--link"
                  >
                    Public Page
                  </Link>
                  {club.isActive === false && (
                    <button
                      type="button"
                      className="button button--primary btn-inline"
                      disabled={deactivating}
                      onClick={handleReactivateClub}
                    >
                      {deactivating ? "Reactivating..." : "Reactivate Club"}
                    </button>
                  )}
                  {club.isActive !== false && (
                    <button
                      type="button"
                      className="button button--danger btn-inline"
                      disabled={deactivating}
                      onClick={handleDeactivateClub}
                    >
                      {deactivating ? "Deactivating..." : "Deactivate Club"}
                    </button>
                  )}
                </div>
              </div>

              {actionMessage && (
                <p className="alert alert--info" style={{ marginTop: 14, marginBottom: 0 }}>
                  {actionMessage}
                </p>
              )}
              {actionError && (
                <p
                  className="alert alert--error"
                  role="alert"
                  style={{ marginTop: 14, marginBottom: 0 }}
                >
                  {actionError}
                </p>
              )}
            </section>

            <section className="portal-panel" aria-label="Club members">
              <div className="section-header-row">
                <h2 className="event-card__title" style={{ marginBottom: 0 }}>
                  Members ({members.length})
                </h2>
                <input
                  type="text"
                  className="form-input"
                  style={{ maxWidth: 280, height: 38 }}
                  placeholder="Search member name, email, or ID"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                />
              </div>

              {visibleMembers.length === 0 ? (
                <div className="empty-state">
                  {members.length === 0
                    ? "No members have joined this club yet."
                    : "No members matched your search."}
                </div>
              ) : (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Student ID</th>
                        <th>Email</th>
                        <th>Joined</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleMembers.map((entry, idx) => {
                        const user = entry.user || entry;
                        const userId = user._id || user.id || entry.userId || idx;
                        return (
                          <tr key={entry._id || userId}>
                            <td>
                              <strong>{user.name || "Student"}</strong>
                            </td>
                            <td>{user.id || user.studentId || "—"}</td>
                            <td>{user.email || "—"}</td>
                            <td>
                              {entry.joinedAt
                                ? new Date(entry.joinedAt).toLocaleDateString()
                                : "—"}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="button button--danger btn-inline"
                                style={{ minHeight: 36, fontSize: 13 }}
                                disabled={removingUserId === userId}
                                onClick={() => handleRemoveMember(entry)}
                              >
                                {removingUserId === userId ? "Removing..." : "Remove"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="portal-panel" aria-label="Club events">
              <div className="section-header-row">
                <h2 className="event-card__title" style={{ marginBottom: 0 }}>
                  Club Events ({clubEvents.length})
                </h2>
                <Link
                  to={`/organizer/events/new?club=${id}`}
                  className="button button--primary btn-inline button--link"
                >
                  + Create Event for Club
                </Link>
              </div>

              {clubEvents.length === 0 ? (
                <p className="portal-subtitle">
                  No events are currently linked to this club.
                </p>
              ) : (
                clubEvents.map((ev) => {
                  const eventId = ev._id || ev.id;
                  const editable = !["cancelled", "completed"].includes(ev.status);
                  return (
                    <div key={eventId} className="item-row">
                      <div>
                        <h3 className="event-card__title" style={{ fontSize: 16, marginBottom: 4 }}>
                          <Link to={`/organizer/events/${eventId}`} className="auth-link">
                            {ev.title}
                          </Link>
                        </h3>
                        <div className="event-card__meta" style={{ marginBottom: 0 }}>
                          <span className="badge">{ev.status}</span>
                          {ev.date && <span>{new Date(ev.date).toLocaleDateString()}</span>}
                          {typeof ev.capacity === "number" && (
                            <span className="badge badge--accent">
                              {ev.registeredCount || 0} / {ev.capacity} registered
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="actions-row">
                        <Link
                          to={`/organizer/events/${eventId}`}
                          className="button button--primary btn-inline button--link"
                        >
                          Manage
                        </Link>
                        {editable && (
                          <Link
                            to={`/organizer/events/${eventId}/edit`}
                            className="button button--secondary btn-inline button--link"
                          >
                            Edit
                          </Link>
                        )}
                      </div>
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
