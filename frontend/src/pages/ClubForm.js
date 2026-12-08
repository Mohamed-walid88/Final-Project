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
  const [logoFile, setLogoFile] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [logoPreview, setLogoPreview] = useState("");

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview("");
      return;
    }

    const preview = URL.createObjectURL(logoFile);
    setLogoPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [logoFile]);

  const displayedLogo = logoPreview || (removeLogo ? "" : form.logo);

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
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const textFields = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
    };

    const payload = new FormData();
    let hasChanges = !isEdit;

    Object.entries(textFields).forEach(([key, value]) => {
      if (!isEdit || !initialData || value !== initialData[key]) {
        payload.append(key, value);
        hasChanges = true;
      }
    });

    if (logoFile) {
      payload.append("image", logoFile);
      hasChanges = true;
    } else if (isEdit && removeLogo) {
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
        const result = await updateClub(id, payload);
        if (result.warning) {
          setNotice(result.warning);
          return;
        }
        navigate(`/organizer/clubs/${id}`);
      } else {
        const result = await createClub(payload);
        const created = result.club || result.data || result;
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

              <div className="form-field">
                <label className="form-label" htmlFor="club-logo">
                  Club logo (optional)
                </label>
                <input
                  id="club-logo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="form-input"
                  disabled={saving}
                  onChange={(event) => {
                    setLogoFile(event.target.files?.[0] || null);
                    setRemoveLogo(false);
                  }}
                />
              </div>

              {displayedLogo && (
                <div className="preview-box" style={{ marginBottom: 18 }}>
                  <img
                    src={displayedLogo}
                    alt="Club logo preview"
                    className="club-logo"
                  />
                  <button
                    type="button"
                    className="button button--secondary btn-inline"
                    disabled={saving}
                    onClick={() => {
                      setLogoFile(null);
                      setForm((previous) => ({ ...previous, logo: "" }));
                      setRemoveLogo(isEdit);
                    }}
                  >
                    Remove logo
                  </button>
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
