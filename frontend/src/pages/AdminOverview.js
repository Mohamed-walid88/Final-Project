import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminOverview } from '../api';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';

function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminOverview();
      setStats(data?.overview || data || {});
    } catch (err) {
      setError(err.message || 'Unable to load platform overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const cards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers ?? stats?.users ?? 0,
      sub: 'Registered students, organizers & admins',
      link: '/admin/users',
      linkText: 'Manage Users →',
    },
    {
      label: 'Student Clubs',
      value: stats?.totalClubs ?? stats?.clubs ?? 0,
      sub: 'Active & pending campus clubs',
      link: '/admin/moderation',
      linkText: 'Moderate Clubs →',
    },
    {
      label: 'Campus Events',
      value: stats?.totalEvents ?? stats?.events ?? 0,
      sub: 'Published, draft & completed events',
      link: '/admin/moderation',
      linkText: 'Moderate Events →',
    },
    {
      label: 'Total Registrations',
      value: stats?.totalRegistrations ?? stats?.registrations ?? 0,
      sub: 'Across all university events',
    },
    {
      label: 'Average Event Rating',
      value:
        stats?.averageRating !== undefined && stats?.averageRating !== null
          ? `${Number(stats.averageRating).toFixed(1)} / 5`
          : '—',
      sub: 'Based on attended student reviews',
      link: '/admin/moderation',
      linkText: 'Moderate Reviews →',
    },
  ];

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '36px 24px 60px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: '26px', color: '#111827' }}>
            Admin Overview
          </h1>
          <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
            Platform-wide metrics and administrative shortcuts
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Link
            to="/admin/users"
            style={{
              textDecoration: 'none',
              padding: '9px 16px',
              borderRadius: '6px',
              background: '#b83b00',
              color: '#fff',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            Manage Users
          </Link>
          <Link
            to="/admin/moderation"
            style={{
              textDecoration: 'none',
              padding: '9px 16px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              background: '#fff',
              color: '#111827',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            Content Moderation
          </Link>
        </div>
      </div>

      {loading ? (
        <Loading message="Loading admin statistics…" />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchOverview} />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '18px',
          }}
        >
          {cards.map((card) => (
            <div
              key={card.label}
              style={{
                background: '#fff',
                borderRadius: '10px',
                padding: '22px 24px',
                border: '1px solid #e5e7eb',
                boxShadow: '0 2px 10px rgb(0 0 0 / 3%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#6b7280',
                    marginBottom: '8px',
                  }}
                >
                  {card.label}
                </div>
                <div
                  style={{
                    fontSize: '32px',
                    fontWeight: 800,
                    color: '#111827',
                    marginBottom: '6px',
                  }}
                >
                  {card.value}
                </div>
                <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '14px' }}>
                  {card.sub}
                </div>
              </div>

              {card.link && (
                <Link
                  to={card.link}
                  style={{
                    textDecoration: 'none',
                    color: '#b83b00',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}
                >
                  {card.linkText}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminOverview;