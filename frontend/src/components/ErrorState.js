import React from 'react';

function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div
      style={{
        background: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '10px',
        padding: '28px 24px',
        textAlign: 'center',
        color: '#991b1b',
      }}
    >
      <h3 style={{ margin: '0 0 6px', fontSize: '16px', fontWeight: 700 }}>{title}</h3>
      <p style={{ margin: '0 0 16px', fontSize: '14px', color: '#b91c1c' }}>
        {message || 'Failed to load data. Please try again.'}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            background: '#b83b00',
            color: '#fff',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Try Again
        </button>
      )}
    </div>
  );
}

export default ErrorState;