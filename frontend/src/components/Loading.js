import React from 'react';

function Loading({ message = 'Loading data…', fullScreen = false }) {
  return (
    <div className={fullScreen ? 'state state--bare' : 'state'} role="status" aria-live="polite">
      <div className="spinner" />
      <span className="state__text" style={{ margin: 0, fontWeight: 500 }}>
        {message}
      </span>
    </div>
  );
}

export default Loading;
