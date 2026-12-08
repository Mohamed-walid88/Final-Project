import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { getProfile, isLoggedIn } from "../api";
import "../styles/ui.css";
import "../styles/student-portal.css";

export default function OrganizerRoute({ children }) {
  const location = useLocation();
  const [status, setStatus] = useState("checking"); // checking | allowed | forbidden | unauth

  useEffect(() => {
    let active = true;

    if (!isLoggedIn()) {
      setStatus("unauth");
      return undefined;
    }

    getProfile()
      .then((user) => {
        if (!active) return;
        const role = user?.role;
        if (role === "organizer" || role === "admin") {
          setStatus("allowed");
        } else {
          setStatus("forbidden");
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          setStatus("unauth");
        } else {
          setStatus("forbidden");
        }
      });

    return () => {
      active = false;
    };
  }, [location.pathname]);

  if (status === "unauth") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (status === "checking") {
    return (
      <main className="portal-page">
        <div className="portal-container">
          <p className="alert alert--info">Verifying organizer access...</p>
        </div>
      </main>
    );
  }

  if (status === "forbidden") {
    return (
      <main className="portal-page">
        <div className="portal-container" style={{ maxWidth: 640 }}>
          <section className="portal-panel">
            <h1 className="portal-title">Organizer Access Required</h1>
            <p className="portal-subtitle" style={{ marginBottom: 18 }}>
              This section is only available to organizer accounts.
            </p>
            <div className="actions-row">
              <Link to="/clubs" className="button button--primary btn-inline button--link">
                Browse Clubs
              </Link>
              <Link to="/events" className="button button--secondary btn-inline button--link">
                Browse Events
              </Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return children;
}
