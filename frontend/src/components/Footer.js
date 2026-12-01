import React from 'react';

function Footer() {
  return (
    <footer
      style={{
        background: '#fff',
        borderTop: '1px solid #e5e7eb',
        marginTop: 'auto',
        padding: '24px',
        color: '#6b7280',
        fontSize: '13px',
      }}
    >
      <div
        style={{
          maxWidth: '1140px',
          margin: '0 auto',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              background: '#b83b00',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '11px',
              fontWeight: 800,
            }}
          >
            UE
          </span>
          <span>
            <strong style={{ color: '#111827' }}>UniEvents</strong> — University Events &amp; Student Clubs Platform
          </span>
        </div>

        <div>© {new Date().getFullYear()} CS-309 System Project. All rights reserved.</div>
      </div>
    </footer>
  );
}

export default Footer;