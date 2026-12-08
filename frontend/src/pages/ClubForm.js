import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createClub, getClub, updateClub } from "../api";
import { Alert, Button, FormField } from "../components/ui";
import "../styles/ui.css";
import "../styles/student-portal.css";
import "../styles/organizer-clubs.css";

export default function ClubForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "",
    logo: "",
  });
  const [initialData, setInitialData] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    setLoading(true);
    setError("");

    getClub(id)
      .then((res) => {
        if (!active) return;
        const club = res.club || res.data || res;
        const loaded = {
          name: club.name || "",
          description: club.description || "",
          category: club.category || "",
          logo: club.logo || "",
        };
        setForm(loaded);
        setInitialData(loaded);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          navigate("/login");
          return;
        }
        setError(err.message || "Failed to load club information.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) errors.name = "Club name is required.";
    if (!form.description.trim()) errors.description = "Description is required.";
    if (!form.category.trim()) errors.category = "Category is required.";
    if (form.logo.trim()) {
      try {
        new URL(form.logo.trim());
      } catch {
        errors.logo = "Logo must be a valid URL (e.g. https://...).";
      }
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        logo: form.logo.trim(),
      };

      if (isEdit) {
        const changes = {};
        Object.keys(payload).forEach((key) => {
          if (!initialData || payload[key] !== initialData[key]) {
            changes[key] = payload[key];
          }
        });

        if (Object.keys(changes).length === 0) {
          setNotice("No changes detected.");
          setSaving(false);
          return;
        }

        await updateClub(id, changes);
        navigate(`/organizer/clubs/${id}`);
      } else {
        const res = await createClub(payload);
        const created = res.club || res.data || res;
        const createdId = created?._id || created?.id;
        navigate(createdId ? `/organizer/clubs/${createdId}` : "/organizer");
      }
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || `Failed to ${isEdit ? "update" : "create"} club.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="portal-page">
      <div className="portal-container" style={{ maxWidth: 720 }}>
        <div style={{ marginBottom: 16 }}>
          <Link to={isEdit ? `/organizer/clubs/${id}` : "/organizer"} className="auth-link">
            ← {isEdit ? "Back to Manage Club" : "Back to Organizer Dashboard"}
          </Link>
        </div>

        <section className="portal-panel">
          <h1 className="portal-title">{isEdit ? "Edit Club" : "Create New Club"}</h1>
          <p className="portal-subtitle" style={{ marginBottom: 20 }}>
            {isEdit
              ? "Update your club details and branding."
              : "Set up a student club to host events and grow your community."}
          </p>

          {loading ? (
            <p className="alert alert--info">Loading club...</p>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <FormField
                id="club-name"
                name="name"
                label="Club Name"
                type="text"
                placeholder="e.g. Robotics & AI Society"
                value={form.name}
                onChange={handleChange}
                error={fieldErrors.name}
                disabled={saving}
                required
              />

              <FormField
                id="club-category"
                name="category"
                label="Category"
                type="text"
                placeholder="e.g. Technology, Arts, Sports"
                value={form.category}
                onChange={handleChange}
                error={fieldErrors.category}
                disabled={saving}
                required
              />

              <div className="form-field">
                <label className="form-label" htmlFor="club-description">
                  Description
                </label>
                <textarea
                  id="club-description"
                  name="description"
                  className={`form-input form-textarea${
                    fieldErrors.description ? " form-input--invalid" : ""
                  }`}
                  placeholder="Describe the club's mission, activities, and who can join..."
                  value={form.description}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
                {fieldErrors.description && (
                  <span className="field-error">{fieldErrors.description}</span>
                )}
              </div>

              <FormField
                id="club-logo"
                name="logo"
                label="Logo URL"
                type="url"
                placeholder="https://example.com/club-logo.png"
                value={form.logo}
                onChange={handleChange}
                error={fieldErrors.logo}
                disabled={saving}
              />

              {form.logo.trim() && !fieldErrors.logo && (
                <div className="preview-box" style={{ marginBottom: 18 }}>
                  <img
                    src={form.logo.trim()}
                    alt="Club logo preview"
                    className="club-logo"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <span className="portal-subtitle">Logo preview</span>
                </div>
              )}

              <Alert>{error}</Alert>
              <Alert variant="info">{notice}</Alert>

              <div className="actions-row" style={{ marginTop: 12 }}>
                <Button
                  type="submit"
                  loading={saving}
                  loadingText={isEdit ? "Saving Changes..." : "Creating Club..."}
                  style={{ width: "auto", padding: "0 24px" }}
                >
                  {isEdit ? "Save Changes" : "Create Club"}
                </Button>
                <Link
                  to={isEdit ? `/organizer/clubs/${id}` : "/organizer"}
                  className="button button--secondary btn-inline button--link"
                >
                  Cancel
                </Link>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
