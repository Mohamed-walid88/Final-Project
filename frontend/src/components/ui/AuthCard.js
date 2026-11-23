import React from 'react';

export default function AuthCard({ title, description, children }) {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <h1 className="auth-title" id="auth-title">{title}</h1>
        {description && <p className="auth-description">{description}</p>}
        {children}
      </section>
    </main>
  );
}
