import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminOverview } from '../api';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import '../styles/student-portal.css';
import '../styles/organizer-clubs.css';
import '../styles/admin.css';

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
    <div className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Admin Overview</h1>
            <p className="portal-subtitle">Platform-wide metrics and administrative shortcuts</p>
          </div>

          <div className="actions-row">
            <Link to="/admin/users" className="btn btn--primary">
              Manage Users
            </Link>
            <Link to="/admin/moderation" className="btn btn--outline">
              Content Moderation
            </Link>
          </div>
        </header>

        {loading ? (
          <Loading message="Loading admin statistics…" />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchOverview} />
        ) : (
          <div className="admin-stats">
            {cards.map((card) => (
              <div key={card.label} className="card admin-stat">
                <div className="stat-card__label">{card.label}</div>
                <div className="admin-stat__value">{card.value}</div>
                <p className="admin-stat__sub">{card.sub}</p>
                {card.link && (
                  <Link to={card.link} className="link-arrow admin-stat__link">
                    {card.linkText}
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminOverview;
