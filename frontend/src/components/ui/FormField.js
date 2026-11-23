import React from 'react';

export default function FormField({ id, label, error, ...inputProps }) {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="form-field">
      <label className="form-label" htmlFor={id}>{label}</label>
      <input
        className={`form-input${error ? ' form-input--invalid' : ''}`}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        {...inputProps}
      />
      {error && <span className="field-error" id={errorId}>{error}</span>}
    </div>
  );
}
