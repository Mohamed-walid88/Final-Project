import React from 'react';

export default function Button({
  children,
  loading = false,
  loadingText = 'Loading…',
  className = '',
  variant = 'primary',
  ...props
}) {
  return (
    <button
      className={`button button--${variant}${className ? ` ${className}` : ''}`}
      {...props}
      disabled={loading || props.disabled}
    >
      {loading ? loadingText : children}
    </button>
  );
}
