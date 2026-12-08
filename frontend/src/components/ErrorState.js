import React from 'react';

function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <h3 className="state__title">{title}</h3>
      <p className="state__text">{message || 'Failed to load data. Please try again.'}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn--primary btn--sm">
          Try Again
        </button>
      )}
    </div>
  );
}

export default ErrorState;
