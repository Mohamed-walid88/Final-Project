import React from 'react';
import { Link } from 'react-router-dom';

function EmptyState({ title = 'No items found', description, actionLabel, actionTo }) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: '10px',
        padding: '40px 24px',
        textAlign: 'center',
        color: '#6b7280',
        border: '1px solid #e5e7eb',
      }}
    >
      <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: '#111827', fontWeight: 700 }}>
        {title}
      </h3>
      {description && (
        <p style={{ margin: '0 auto 16px', maxWidth: '440px', fontSize: '14px', lineHeight: 1.5 }}>
          {description}
        </p>
      )}
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          style={{
            display: 'inline-block',
            textDecoration: 'none',
            padding: '9px 18px',
            borderRadius: '6px',
            background: '#b83b00',
            color: '#fff',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export default EmptyState;