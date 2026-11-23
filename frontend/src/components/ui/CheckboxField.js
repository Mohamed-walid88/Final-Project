import React from 'react';

export default function CheckboxField({ id, checked, onChange, children }) {
  return (
    <label className="checkbox-field" htmlFor={id}>
      <input
        className="checkbox-input"
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
      />
      <span>{children}</span>
    </label>
  );
}
