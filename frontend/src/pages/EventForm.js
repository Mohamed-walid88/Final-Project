import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createEvent, getEvent, getProfile, isLoggedIn, listClubs, updateEvent } from "../api";
import { Alert, Button, FormField } from "../components/ui";
import "../styles/ui.css";
import "../styles/student-portal.css";
import "../styles/organizer-clubs.css";

function extractClubs(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  return payload.clubs || payload.data || [];
}

function getLocalTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateInput(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

const STATUS_OPTIONS_BY_CURRENT = {
  draft: [
    { value: "draft", label: "Draft (hidden from students)" },
    { value: "published", label: "Published (visible to students)" },
    { value: "cancelled", label: "Cancelled" },
  ],
  published: [
    { value: "published", label: "Published" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
  ],
};

export default function EventForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    instructorName: "",
    date: "",
    startTime: "",
    endTime: "",
    location: "",
    capacity: "30",
    poster: "",
    club: searchParams.get("club") || "",
    status: "draft",
  });

  const [initialForm, setInitialForm] = useState(null);
  const [currentStatus, setCurrentStatus] = useState("draft");
  const [registeredCount, setRegisteredCount] = useState(0);
  const [ownedClubs, setOwnedClubs] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [posterFile, setPosterFile] = useState(null);
  const [removePoster, setRemovePoster] = useState(false);
  const [posterPreview, setPosterPreview] = useState("");

  useEffect(() => {
    if (!posterFile) {
      setPosterPreview("");
      return;
    }

    const preview = URL.createObjectURL(posterFile);
    setPosterPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [posterFile]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    const tasks = [
      getProfile(),
      listClubs().catch(() => ({ clubs: [] })),
      isEdit ? getEvent(id) : Promise.resolve(null),
    ];

    Promise.all(tasks)
      .then(([user, clubsRes, eventRes]) => {
        if (!active) return;

        const allClubs = extractClubs(clubsRes).filter((c) => c.isActive !== false);
        const myUserId = user?._id || user?.id;
        const myClubs =
          user?.role === "admin"
            ? allClubs
            : allClubs.filter((club) => {
                const ownerId =
                  club.organizer?._id || club.organizer?.id || club.organizer;
                return ownerId && String(ownerId) === String(myUserId);
              });
        setOwnedClubs(myClubs);

        if (isEdit && eventRes) {
          const ev = eventRes.event || eventRes.data || eventRes;
          const loaded = {
            title: ev.title || "",
            description: ev.description || "",
            category: ev.category || "",
            instructorName: ev.instructorName || "",
            date: formatDateInput(ev.date),
            startTime: ev.startTime || "",
            endTime: ev.endTime || "",
            location: ev.location || "",
            capacity: ev.capacity !== undefined ? String(ev.capacity) : "",
            poster: ev.poster || "",
            club: ev.club?._id || ev.club?.id || ev.club || "",
            status: ev.status || "draft",
          };
          setForm(loaded);
          setInitialForm(loaded);
          setCurrentStatus(ev.status || "draft");
          setRegisteredCount(Number(eventRes.registeredCount || 0));
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          navigate("/login");
          return;
        }
        setError(err.message || "Failed to load form data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const isLocked = isEdit && ["cancelled", "completed"].includes(currentStatus);
  const displayedPoster = posterPreview || (removePoster ? "" : form.poster);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errors = {};
    if (!form.title.trim()) errors.title = "Event title is required.";
    if (!form.description.trim()) errors.description = "Description is required.";
    if (!form.category.trim()) errors.category = "Category is required.";
    if (!form.instructorName.trim()) errors.instructorName = "Instructor name is required.";
    if (!form.location.trim()) errors.location = "Location is required.";
    if (!form.date) {
      errors.date = "Date is required.";
    } else if (!isEdit && form.date < getLocalTodayString()) {
      errors.date = "Event date cannot be in the past.";
    }
    if (!form.startTime) errors.startTime = "Start time is required.";
    if (!form.endTime) {
      errors.endTime = "End time is required.";
    } else if (form.startTime && form.endTime <= form.startTime) {
      errors.endTime = "End time must be after start time.";
    }

    const cap = Number(form.capacity);
    if (!Number.isInteger(cap) || cap < 1) {
      errors.capacity = "Capacity must be a whole number of at least 1.";
    } else if (isEdit && cap < registeredCount) {
      errors.capacity = `Capacity cannot be lower than current registrations (${registeredCount}).`;
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (isLocked) {
      setError(`A ${currentStatus} event cannot be edited.`);
      return;
    }

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const fields = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      instructorName: form.instructorName.trim(),
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      location: form.location.trim(),
      capacity: Number(form.capacity),
      club: form.club || "",
      status: form.status,
    };

    const payload = new FormData();
    let hasChanges = !isEdit;

    if (isEdit) {
      Object.entries(fields).forEach(([key, value]) => {
        const previous =
          key === "capacity" ? Number(initialForm?.[key]) : initialForm?.[key];
        const same =
          key === "club" ? (value || "") === (previous || "") : value === previous;

        if (!same) {
          payload.append(key, String(value));
          hasChanges = true;
        }
      });
    } else {
      Object.entries(fields).forEach(([key, value]) => {
        if (key !== "club" || value) payload.append(key, String(value));
      });
    }

    if (posterFile) {
      payload.append("image", posterFile);
      hasChanges = true;
    } else if (isEdit && removePoster) {
      payload.append("removeImage", "true");
      hasChanges = true;
    }

    if (isEdit && !hasChanges) {
      setNotice("No changes detected.");
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        const result = await updateEvent(id, payload);
        if (result.warning) {
          setNotice(result.warning);
          return;
        }
        navigate(`/organizer/events/${id}`);
      } else {
        const result = await createEvent(payload);
        const created = result.event || result.data || result;
        const createdId = created?._id || created?.id;
        navigate(createdId ? `/organizer/events/${createdId}` : "/organizer");
      }
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || `Failed to ${isEdit ? "update" : "create"} event.`);
    } finally {
      setSaving(false);
    }
  };

  const statusOptions = isEdit
    ? STATUS_OPTIONS_BY_CURRENT[currentStatus] || [
        { value: currentStatus, label: currentStatus },
      ]
    : [
        { value: "draft", label: "Draft (save without publishing)" },
        { value: "published", label: "Published (open for students)" },
      ];

  return (
    <main className="portal-page">
      <div className="portal-container" style={{ maxWidth: 820 }}>
        <div style={{ marginBottom: 16 }}>
          <Link to={isEdit ? `/organizer/events/${id}` : "/organizer"} className="auth-link">
            ← {isEdit ? "Back to Manage Event" : "Back to Organizer Dashboard"}
          </Link>
        </div>

        <section className="portal-panel">
          <h1 className="portal-title">{isEdit ? "Edit Event" : "Create New Event"}</h1>
          <p className="portal-subtitle" style={{ marginBottom: 20 }}>
            {isEdit
              ? "Update event schedule, capacity, club link, or publication status."
              : "Fill in the details to create a draft or publish an event immediately."}
          </p>

          {loading ? (
            <p className="alert alert--info">Loading event form...</p>
          ) : (
            <>
              {isLocked && (
                <p className="alert alert--error" role="alert">
                  This event is {currentStatus} and can no longer be edited.
                </p>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <FormField
                  id="event-title"
                  name="title"
                  label="Event Title"
                  type="text"
                  placeholder="e.g. Intro to React Workshop"
                  value={form.title}
                  onChange={handleChange}
                  error={fieldErrors.title}
                  disabled={saving || isLocked}
                  required
                />

                <div className="form-field">
                  <label className="form-label" htmlFor="event-description">
                    Description
                  </label>
                  <textarea
                    id="event-description"
                    name="description"
                    className={`form-input form-textarea${
                      fieldErrors.description ? " form-input--invalid" : ""
                    }`}
                    placeholder="What will attendees learn or do in this event?"
                    value={form.description}
                    onChange={handleChange}
                    disabled={saving || isLocked}
                    required
                  />
                  {fieldErrors.description && (
                    <span className="field-error">{fieldErrors.description}</span>
                  )}
                </div>

                <div className="form-grid-2">
                  <FormField
                    id="event-category"
                    name="category"
                    label="Category"
                    type="text"
                    placeholder="e.g. Workshop, Seminar, Competition"
                    value={form.category}
                    onChange={handleChange}
                    error={fieldErrors.category}
                    disabled={saving || isLocked}
                    required
                  />

                  <FormField
                    id="event-instructor"
                    name="instructorName"
                    label="Instructor / Speaker Name"
                    type="text"
                    placeholder="e.g. Dr. Ahmed Hassan"
                    value={form.instructorName}
                    onChange={handleChange}
                    error={fieldErrors.instructorName}
                    disabled={saving || isLocked}
                    required
                  />
                </div>

                <div className="form-grid-2">
                  <FormField
                    id="event-date"
                    name="date"
                    label="Date"
                    type="date"
                    min={isEdit ? undefined : getLocalTodayString()}
                    value={form.date}
                    onChange={handleChange}
                    error={fieldErrors.date}
                    disabled={saving || isLocked}
                    required
                  />

                  <FormField
                    id="event-location"
                    name="location"
                    label="Location"
                    type="text"
                    placeholder="e.g. Hall B2, Engineering Building"
                    value={form.location}
                    onChange={handleChange}
                    error={fieldErrors.location}
                    disabled={saving || isLocked}
                    required
                  />
                </div>

                <div className="form-grid-2">
                  <FormField
                    id="event-start-time"
                    name="startTime"
                    label="Start Time"
                    type="time"
                    value={form.startTime}
                    onChange={handleChange}
                    error={fieldErrors.startTime}
                    disabled={saving || isLocked}
                    required
                  />

                  <FormField
                    id="event-end-time"
                    name="endTime"
                    label="End Time"
                    type="time"
                    value={form.endTime}
                    onChange={handleChange}
                    error={fieldErrors.endTime}
                    disabled={saving || isLocked}
                    required
                  />
                </div>

                <div className="form-grid-2">
                  <FormField
                    id="event-capacity"
                    name="capacity"
                    label={`Capacity${
                      isEdit ? ` (Current registrations: ${registeredCount})` : ""
                    }`}
                    type="number"
                    min={isEdit ? Math.max(1, registeredCount) : 1}
                    step="1"
                    value={form.capacity}
                    onChange={handleChange}
                    error={fieldErrors.capacity}
                    disabled={saving || isLocked}
                    required
                  />

                  <div className="form-field">
                    <label className="form-label" htmlFor="event-club">
                      Club (Optional)
                    </label>
                    <select
                      id="event-club"
                      name="club"
                      className="form-input"
                      value={form.club}
                      onChange={handleChange}
                      disabled={saving || isLocked}
                    >
                      <option value="">Independent Event (No Club)</option>
                      {ownedClubs.map((club) => {
                        const cid = club._id || club.id;
                        return (
                          <option key={cid} value={cid}>
                            {club.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-label" htmlFor="event-poster">
                      Poster image (optional)
                    </label>
                    <input
                      id="event-poster"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="form-input"
                      disabled={saving || isLocked}
                      onChange={(event) => {
                        setPosterFile(event.target.files?.[0] || null);
                        setRemovePoster(false);
                      }}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="event-status">
                      Status
                    </label>
                    <select
                      id="event-status"
                      name="status"
                      className="form-input"
                      value={form.status}
                      onChange={handleChange}
                      disabled={saving || isLocked}
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {displayedPoster && (
                  <div style={{ marginBottom: 18 }}>
                    <img
                      src={displayedPoster}
                      alt="Event poster preview"
                      className="preview-poster"
                    />
                    <button
                      type="button"
                      className="button button--secondary btn-inline"
                      disabled={saving || isLocked}
                      onClick={() => {
                        setPosterFile(null);
                        setForm((previous) => ({ ...previous, poster: "" }));
                        setRemovePoster(isEdit);
                      }}
                    >
                      Remove poster
                    </button>
                  </div>
                )}

                <Alert>{error}</Alert>
                <Alert variant="info">{notice}</Alert>

                <div className="actions-row" style={{ marginTop: 12 }}>
                  {!isLocked && (
                    <Button
                      type="submit"
                      loading={saving}
                      loadingText={isEdit ? "Saving Changes..." : "Creating Event..."}
                      style={{ width: "auto", padding: "0 24px" }}
                    >
                      {isEdit ? "Save Changes" : "Create Event"}
                    </Button>
                  )}
                  <Link
                    to={isEdit ? `/organizer/events/${id}` : "/organizer"}
                    className="button button--secondary btn-inline button--link"
                  >
                    Cancel
                  </Link>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
