import { useEffect, useRef, useState } from "react";
import Navbar from "../components/Navbar";
import { Alert, Button, FormField } from "../components/ui";
import {
  createClub,
  createEvent,
  deleteClubLogo,
  deleteEventPoster,
  getImageUrl,
  getOrganizerDashboard,
  getProfile,
  listClubs,
  uploadClubLogo,
  uploadEventPoster,
} from "../api";
import "../components/ui/ui.css";
import "./student-portal.css";

const EMPTY_CLUB = { name: "", description: "", category: "" };
const EMPTY_EVENT = {
  title: "",
  description: "",
  category: "",
  instructorName: "",
  date: "",
  startTime: "",
  endTime: "",
  location: "",
  capacity: "20",
  status: "draft",
  club: "",
};

function organizerIdOf(club) {
  return String(club.organizer?._id || club.organizer);
}

export default function OrganizerManagement() {
  const [user, setUser] = useState(null);
  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingClub, setSavingClub] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [imageAction, setImageAction] = useState("");
  const [clubForm, setClubForm] = useState(EMPTY_CLUB);
  const [clubLogoFile, setClubLogoFile] = useState(null);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [eventPosterFile, setEventPosterFile] = useState(null);
  const clubLogoInput = useRef(null);
  const eventPosterInput = useRef(null);

  useEffect(() => {
    let active = true;

    const loadOrganizerData = async () => {
      try {
        const profile = await getProfile();
        if (!active) return;

        if (!["organizer", "admin"].includes(profile.role)) {
          setAccessDenied(true);
          return;
        }

        setUser(profile);
        const [clubResponse, dashboard] = await Promise.all([
          listClubs(),
          getOrganizerDashboard(),
        ]);
        if (!active) return;

        const allClubs = clubResponse.clubs || [];
        setClubs(
          profile.role === "admin"
            ? allClubs
            : allClubs.filter((club) => organizerIdOf(club) === String(profile._id))
        );

        const eventMap = new Map(
          [...(dashboard.upcoming || []), ...(dashboard.past || [])]
            .map((event) => [String(event._id), event])
        );
        setEvents(Array.from(eventMap.values()));
      } catch (loadError) {
        if (active) setError(loadError.message || "Unable to load organizer data.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOrganizerData();
    return () => {
      active = false;
    };
  }, []);

  const updateClubInList = (updatedClub) => {
    setClubs((current) =>
      current.map((club) =>
        String(club._id) === String(updatedClub._id) ? { ...club, ...updatedClub } : club
      )
    );
  };

  const updateEventInList = (updatedEvent) => {
    setEvents((current) =>
      current.map((event) =>
        String(event._id) === String(updatedEvent._id) ? { ...event, ...updatedEvent } : event
      )
    );
  };

  const handleCreateClub = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSavingClub(true);

    try {
      const result = await createClub(clubForm);
      let club = result.club;
      const logoFile = clubLogoFile;
      setClubs((current) => [club, ...current]);
      setClubForm(EMPTY_CLUB);
      setClubLogoFile(null);
      if (clubLogoInput.current) clubLogoInput.current.value = "";

      if (logoFile) {
        try {
          const uploaded = await uploadClubLogo(club._id, logoFile);
          club = { ...club, logo: uploaded.logo };
          updateClubInList(club);
        } catch (uploadError) {
          setError(`Club created, but its logo could not be uploaded: ${uploadError.message}`);
          return;
        }
      }

      setNotice("Club created successfully.");
    } catch (createError) {
      setError(createError.message || "Unable to create the club.");
    } finally {
      setSavingClub(false);
    }
  };

  const handleCreateEvent = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSavingEvent(true);

    try {
      const result = await createEvent({
        ...eventForm,
        capacity: Number(eventForm.capacity),
        club: eventForm.club || null,
      });
      let createdEvent = result.event;
      const posterFile = eventPosterFile;
      setEvents((current) => [createdEvent, ...current]);
      setEventForm(EMPTY_EVENT);
      setEventPosterFile(null);
      if (eventPosterInput.current) eventPosterInput.current.value = "";

      if (posterFile) {
        try {
          const uploaded = await uploadEventPoster(createdEvent._id, posterFile);
          createdEvent = { ...createdEvent, poster: uploaded.poster };
          updateEventInList(createdEvent);
        } catch (uploadError) {
          setError(`Event created, but its poster could not be uploaded: ${uploadError.message}`);
          return;
        }
      }

      setNotice("Event created successfully.");
    } catch (createError) {
      setError(createError.message || "Unable to create the event.");
    } finally {
      setSavingEvent(false);
    }
  };

  const handleClubLogoUpload = async (club, file) => {
    setError("");
    setNotice("");
    setImageAction(`club-${club._id}`);
    try {
      const result = await uploadClubLogo(club._id, file);
      updateClubInList({ ...club, logo: result.logo });
      setNotice(`Logo updated for ${club.name}.`);
    } catch (uploadError) {
      setError(uploadError.message || "Unable to upload the club logo.");
    } finally {
      setImageAction("");
    }
  };

  const handleClubLogoDelete = async (club) => {
    setError("");
    setNotice("");
    setImageAction(`club-${club._id}`);
    try {
      await deleteClubLogo(club._id);
      updateClubInList({ ...club, logo: "" });
      setNotice(`Logo removed from ${club.name}.`);
    } catch (deleteError) {
      setError(deleteError.message || "Unable to remove the club logo.");
    } finally {
      setImageAction("");
    }
  };

  const handleEventPosterUpload = async (event, file) => {
    setError("");
    setNotice("");
    setImageAction(`event-${event._id}`);
    try {
      const result = await uploadEventPoster(event._id, file);
      updateEventInList({ ...event, poster: result.poster });
      setNotice(`Poster updated for ${event.title}.`);
    } catch (uploadError) {
      setError(uploadError.message || "Unable to upload the event poster.");
    } finally {
      setImageAction("");
    }
  };

  const handleEventPosterDelete = async (event) => {
    setError("");
    setNotice("");
    setImageAction(`event-${event._id}`);
    try {
      await deleteEventPoster(event._id);
      updateEventInList({ ...event, poster: "" });
      setNotice(`Poster removed from ${event.title}.`);
    } catch (deleteError) {
      setError(deleteError.message || "Unable to remove the event poster.");
    } finally {
      setImageAction("");
    }
  };

  const setEventField = (field, value) => {
    setEventForm((current) => ({ ...current, [field]: value }));
  };

  return (
    <>
      <Navbar />
      <main className="portal-page">
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <h1 className="portal-title">Organizer tools</h1>
          <p className="portal-subtitle">
            Create clubs and events, then upload or remove their images.
          </p>

          {error && <Alert>{error}</Alert>}
          {notice && <Alert variant="info">{notice}</Alert>}
          {loading && <p className="alert alert--info">Loading organizer tools…</p>}
          {accessDenied && (
            <Alert>You need an organizer or admin account to manage clubs and events.</Alert>
          )}

          {!loading && !accessDenied && user && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                  gap: 20,
                  marginTop: 24,
                }}
              >
                <section className="portal-panel">
                  <h2>Create a club</h2>
                  <form onSubmit={handleCreateClub}>
                    <FormField
                      id="clubName"
                      label="Club name"
                      value={clubForm.name}
                      onChange={(event) =>
                        setClubForm((current) => ({ ...current, name: event.target.value }))
                      }
                      required
                    />
                    <FormField
                      id="clubCategory"
                      label="Category"
                      value={clubForm.category}
                      onChange={(event) =>
                        setClubForm((current) => ({ ...current, category: event.target.value }))
                      }
                      required
                    />
                    <div className="form-field">
                      <label className="form-label" htmlFor="clubDescription">Description</label>
                      <textarea
                        id="clubDescription"
                        className="form-input"
                        rows="3"
                        value={clubForm.description}
                        onChange={(event) =>
                          setClubForm((current) => ({
                            ...current,
                            description: event.target.value,
                          }))
                        }
                        required
                        style={{ height: "auto", padding: 12, resize: "vertical" }}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="newClubLogo">Club logo (optional)</label>
                      <input
                        id="newClubLogo"
                        type="file"
                        ref={clubLogoInput}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => setClubLogoFile(event.target.files?.[0] || null)}
                      />
                    </div>
                    <Button type="submit" loading={savingClub} loadingText="Creating club…">
                      Create Club
                    </Button>
                  </form>
                </section>

                <section className="portal-panel">
                  <h2>Create an event</h2>
                  <form onSubmit={handleCreateEvent}>
                    <FormField
                      id="eventTitle"
                      label="Event title"
                      value={eventForm.title}
                      onChange={(event) => setEventField("title", event.target.value)}
                      required
                    />
                    <FormField
                      id="eventCategory"
                      label="Category"
                      value={eventForm.category}
                      onChange={(event) => setEventField("category", event.target.value)}
                      required
                    />
                    <FormField
                      id="instructorName"
                      label="Instructor name"
                      value={eventForm.instructorName}
                      onChange={(event) => setEventField("instructorName", event.target.value)}
                      required
                    />
                    <div className="form-field">
                      <label className="form-label" htmlFor="eventDescription">Description</label>
                      <textarea
                        id="eventDescription"
                        className="form-input"
                        rows="3"
                        value={eventForm.description}
                        onChange={(event) => setEventField("description", event.target.value)}
                        required
                        style={{ height: "auto", padding: 12, resize: "vertical" }}
                      />
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: 12,
                      }}
                    >
                      <FormField
                        id="eventDate"
                        label="Date"
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        value={eventForm.date}
                        onChange={(event) => setEventField("date", event.target.value)}
                        required
                      />
                      <FormField
                        id="eventCapacity"
                        label="Capacity"
                        type="number"
                        min="1"
                        step="1"
                        value={eventForm.capacity}
                        onChange={(event) => setEventField("capacity", event.target.value)}
                        required
                      />
                      <FormField
                        id="eventStartTime"
                        label="Start time"
                        type="time"
                        value={eventForm.startTime}
                        onChange={(event) => setEventField("startTime", event.target.value)}
                        required
                      />
                      <FormField
                        id="eventEndTime"
                        label="End time"
                        type="time"
                        value={eventForm.endTime}
                        onChange={(event) => setEventField("endTime", event.target.value)}
                        required
                      />
                    </div>
                    <FormField
                      id="eventLocation"
                      label="Location"
                      value={eventForm.location}
                      onChange={(event) => setEventField("location", event.target.value)}
                      required
                    />
                    <div className="form-field">
                    <label className="form-label" htmlFor="eventStatus">Initial status</label>
                    <select
                      id="eventStatus"
                      className="form-input"
                      value={eventForm.status}
                      onChange={(event) => setEventField("status", event.target.value)}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="eventClub">Club (optional)</label>
                      <select
                        id="eventClub"
                        className="form-input"
                        value={eventForm.club}
                        onChange={(event) => setEventField("club", event.target.value)}
                      >
                        <option value="">No club</option>
                        {clubs.map((club) => (
                          <option key={club._id} value={club._id}>{club.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="newEventPoster">Event poster (optional)</label>
                      <input
                        id="newEventPoster"
                        type="file"
                        ref={eventPosterInput}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => setEventPosterFile(event.target.files?.[0] || null)}
                      />
                    </div>
                    <Button type="submit" loading={savingEvent} loadingText="Creating event…">
                      Create Event
                    </Button>
                  </form>
                </section>
              </div>

              <section className="portal-panel">
                <h2>Your clubs</h2>
                {clubs.length === 0 ? (
                  <p className="portal-subtitle">No active clubs found.</p>
                ) : (
                  <div className="events-grid">
                    {clubs.map((club) => (
                      <article className="event-card" key={club._id}>
                        {club.logo ? (
                          <img
                            src={getImageUrl(club.logo)}
                            alt={`${club.name} logo`}
                            className="event-card__poster"
                          />
                        ) : (
                          <div className="event-card__placeholder">No Logo</div>
                        )}
                        <div className="event-card__body">
                          <h3 className="event-card__title">{club.name}</h3>
                          <p className="portal-subtitle">{club.category}</p>
                          <label className="form-label" htmlFor={`club-logo-${club._id}`}>
                            Upload or replace logo
                          </label>
                          <input
                            id={`club-logo-${club._id}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={imageAction === `club-${club._id}`}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void handleClubLogoUpload(club, file);
                              event.target.value = "";
                            }}
                          />
                          {club.logo && (
                            <button
                              className="button"
                              type="button"
                              disabled={imageAction === `club-${club._id}`}
                              onClick={() => handleClubLogoDelete(club)}
                              style={{ marginTop: 12, padding: "8px 12px" }}
                            >
                              Remove logo
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="portal-panel">
                <h2>Your events</h2>
                {events.length === 0 ? (
                  <p className="portal-subtitle">No events found.</p>
                ) : (
                  <div className="events-grid">
                    {events.map((event) => (
                      <article className="event-card" key={event._id}>
                        {event.poster ? (
                          <img
                            src={getImageUrl(event.poster)}
                            alt={`${event.title} poster`}
                            className="event-card__poster"
                          />
                        ) : (
                          <div className="event-card__placeholder">No Poster</div>
                        )}
                        <div className="event-card__body">
                          <h3 className="event-card__title">{event.title}</h3>
                          <p className="portal-subtitle">{event.status}</p>
                          <label className="form-label" htmlFor={`event-poster-${event._id}`}>
                            Upload or replace poster
                          </label>
                          <input
                            id={`event-poster-${event._id}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={imageAction === `event-${event._id}`}
                            onChange={(inputEvent) => {
                              const file = inputEvent.target.files?.[0];
                              if (file) void handleEventPosterUpload(event, file);
                              inputEvent.target.value = "";
                            }}
                          />
                          {event.poster && (
                            <button
                              className="button"
                              type="button"
                              disabled={imageAction === `event-${event._id}`}
                              onClick={() => handleEventPosterDelete(event)}
                              style={{ marginTop: 12, padding: "8px 12px" }}
                            >
                              Remove poster
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </>
  );
}
