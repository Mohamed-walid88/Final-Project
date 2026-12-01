import React from 'react';

function Loading({ message = 'Loading data…', fullScreen = false }) {
  return (
    <div
      style={{
        background: fullScreen ? 'transparent' : '#fff',
        borderRadius: fullScreen ? 0 : '10px',
        padding: fullScreen ? '80px 24px' : '40px 24px',
        textAlign: 'center',
        color: '#6b7280',
        border: fullScreen ? 'none' : '1px solid #e5e7eb',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
      }}
    >
      <div
        style={{
          width: '32px',
          height: '32px',
          border: '3px solid #f3f4f6',
          borderTop: '3px solid #b83b00',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      <span style={{ fontSize: '14px', fontWeight: 500 }}>{message}</span>
    </div>
  );
}

export default Loading;