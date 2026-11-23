import React from 'react';

export default function Button({ children, loading = false, loadingText = 'Loading…', ...props }) {
  return (
    <button className="button button--primary" {...props} disabled={loading || props.disabled}>
      {loading ? loadingText : children}
    </button>
  );
}
