import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isLoggedIn, listClubs, listEvents } from '../api';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';

function Landing() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loggedIn = isLoggedIn();

  const fetchHighlights = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [eventsRes, clubsRes] = await Promise.all([
        listEvents({ limit: 3 }),
        listClubs({ limit: 3 }),
      ]);

      const eventList = Array.isArray(eventsRes) ? eventsRes : eventsRes?.events || [];
      const clubList = Array.isArray(clubsRes) ? clubsRes : clubsRes?.clubs || [];

      setEvents(eventList.slice(0, 3));
      setClubs(clubList.slice(0, 3));
    } catch (err) {
      setError(err.message || 'Unable to load featured events and clubs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHighlights();
  }, [fetchHighlights]);

  const fetchSearchResults = async (query) => {
    setLoading(true);
    setError('');
    try {
      const [eventsRes, clubsRes] = await Promise.all([
        listEvents({ q: query, limit: 50 }),
        listClubs({ search: query }),
      ]);

      const eventList = Array.isArray(eventsRes) ? eventsRes : eventsRes?.events || [];
      const clubList = Array.isArray(clubsRes) ? clubsRes : clubsRes?.clubs || [];
      setEvents(eventList);
      setClubs(clubList);
    } catch (err) {
      setEvents([]);
      setClubs([]);
      setError(err.message || 'Unable to search events and clubs.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSearch = async (event) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setActiveSearch(trimmed);
    if (!trimmed) {
      fetchHighlights();
      return;
    }

    fetchSearchResults(trimmed);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setActiveSearch('');
    fetchHighlights();
  };

  // حماية الأكشنز: الزائر يقدر يتصفح، لكن لو حاول يسجل في إيفينت أو نادي يتحول لـ Login
  const handleProtectedAction = (targetPath) => {
    if (!loggedIn) {
      navigate('/login', { state: { from: { pathname: targetPath } } });
      return;
    }
    navigate(targetPath);
  };

  return (
    <div style={{ background: '#f5f6f8', minHeight: 'calc(100vh - 140px)' }}>
      {/* 1. Hero Section */}
      <section
        style={{
          background: 'linear-gradient(135deg, #b83b00 0%, #7c2600 100%)',
          color: '#fff',
          padding: '64px 24px',
        }}
      >
        <div style={{ maxWidth: '980px', margin: '0 auto', textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '5px 14px',
              borderRadius: '999px',
              background: 'rgb(255 255 255 / 15%)',
              fontSize: '13px',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            Campus Life • Workshops • Student Communities
          </span>

          <h1
            style={{
              margin: '0 0 16px',
              fontSize: 'clamp(28px, 4vw, 44px)',
              fontWeight: 800,
              lineHeight: 1.2,
            }}
          >
            Discover University Events &amp; Student Clubs
          </h1>

          <p
            style={{
              margin: '0 auto 28px',
              maxWidth: '640px',
              fontSize: '16px',
              lineHeight: 1.6,
              color: 'rgb(255 255 255 / 90%)',
            }}
          >
            Browse upcoming campus workshops and clubs freely. Sign in or create a student account
            to register for seats, join clubs, and manage your schedule.
          </p>

          <form
            onSubmit={handleQuickSearch}
            style={{
              maxWidth: '600px',
              margin: '0 auto 24px',
              display: 'flex',
              gap: '8px',
              background: '#fff',
              padding: '6px',
              borderRadius: '10px',
              boxShadow: '0 10px 25px rgb(0 0 0 / 18%)',
            }}
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events by title, instructor, category, or club…"
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                padding: '10px 14px',
                fontSize: '15px',
                color: '#111827',
                borderRadius: '6px',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '10px 22px',
                borderRadius: '7px',
                border: 'none',
                background: '#b83b00',
                color: '#fff',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Search
            </button>
            {activeSearch && (
              <button
                type="button"
                onClick={handleClearSearch}
                style={{
                  padding: '10px 14px',
                  borderRadius: '7px',
                  border: '1px solid #d1d5db',
                  background: '#fff',
                  color: '#374151',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Clear
              </button>
            )}
          </form>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <Link
              to="/events"
              style={{
                textDecoration: 'none',
                padding: '11px 22px',
                borderRadius: '8px',
                background: '#fff',
                color: '#b83b00',
                fontWeight: 700,
                fontSize: '14px',
              }}
            >
              Browse All Events
            </Link>
            <Link
              to="/clubs"
              style={{
                textDecoration: 'none',
                padding: '11px 22px',
                borderRadius: '8px',
                background: 'rgb(255 255 255 / 14%)',
                border: '1px solid rgb(255 255 255 / 35%)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '14px',
              }}
            >
              Explore Clubs
            </Link>
            {!loggedIn && (
              <Link
                to="/register"
                style={{
                  textDecoration: 'none',
                  padding: '11px 22px',
                  borderRadius: '8px',
                  background: '#111827',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '14px',
                }}
              >
                Student Sign Up
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 2. Featured Upcoming Events */}
      <section style={{ maxWidth: '1060px', margin: '0 auto', padding: '44px 24px 20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            gap: '12px',
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: '22px', color: '#111827' }}>
              {activeSearch ? 'Matching Upcoming Events' : 'Featured Upcoming Events'}
            </h2>
            <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
              {activeSearch
                ? `Search results for "${activeSearch}"`
                : 'Workshops, talks, and campus activities open for registration'}
            </p>
          </div>
          <Link
            to="/events"
            style={{ textDecoration: 'none', color: '#b83b00', fontWeight: 700, fontSize: '14px' }}
          >
            View all →
          </Link>
        </div>

        {loading ? (
          <Loading message="Loading upcoming events…" />
        ) : error ? (
          <ErrorState
            message={error}
            onRetry={() => activeSearch ? fetchSearchResults(activeSearch) : fetchHighlights()}
          />
        ) : events.length === 0 ? (
          <EmptyState
            title={activeSearch ? 'No matching events found' : 'No published events right now'}
            description={
              activeSearch
                ? 'Try another search term or clear your search to see featured events.'
                : 'Check back soon for upcoming workshops or explore student clubs.'
            }
            actionLabel={activeSearch ? undefined : 'Explore Clubs'}
            actionTo={activeSearch ? undefined : '/clubs'}
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '18px',
            }}
          >
            {events.map((ev) => {
              const eventId = ev._id || ev.id;
              return (
                <div
                  key={eventId}
                  style={{
                    background: '#fff',
                    borderRadius: '10px',
                    border: '1px solid #e5e7eb',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 10px rgb(0 0 0 / 3%)',
                  }}
                >
                  <div>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        background: '#fff3ed',
                        color: '#b83b00',
                        fontSize: '12px',
                        fontWeight: 600,
                        marginBottom: '10px',
                      }}
                    >
                      {ev.category || 'Campus Event'}
                    </span>
                    <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: '#111827' }}>
                      {ev.title}
                    </h3>
                    <p
                      style={{
                        margin: '0 0 14px',
                        fontSize: '13px',
                        color: '#6b7280',
                        lineHeight: 1.5,
                      }}
                    >
                      {ev.description?.slice(0, 110) ||
                        'Join this campus activity to learn and connect.'}
                    </p>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: '#374151',
                        marginBottom: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>📍 {ev.location || 'Main Campus'}</span>
                      <span>
                        📅 {ev.date ? new Date(ev.date).toLocaleDateString() : 'Upcoming'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Link
                        to={`/events/${eventId}`}
                        style={{
                          flex: 1,
                          textAlign: 'center',
                          textDecoration: 'none',
                          padding: '9px 12px',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db',
                          background: '#fff',
                          color: '#111827',
                          fontWeight: 600,
                          fontSize: '13px',
                        }}
                      >
                        Browse
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleProtectedAction(`/events/${eventId}`)}
                        style={{
                          flex: 1,
                          padding: '9px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#b83b00',
                          color: '#fff',
                          fontWeight: 600,
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        {loggedIn ? 'Register' : 'Sign in to Register'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Popular Student Clubs */}
      <section style={{ maxWidth: '1060px', margin: '0 auto', padding: '24px 24px 56px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            gap: '12px',
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: '22px', color: '#111827' }}>
              {activeSearch ? 'Matching Student Clubs' : 'Popular Student Clubs'}
            </h2>
            <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
              {activeSearch
                ? `Search results for "${activeSearch}"`
                : 'Connect with student organizations matching your interests'}
            </p>
          </div>
          <Link
            to="/clubs"
            style={{ textDecoration: 'none', color: '#b83b00', fontWeight: 700, fontSize: '14px' }}
          >
            All clubs →
          </Link>
        </div>

        {loading ? (
          <Loading message="Loading clubs…" />
        ) : error ? (
          <ErrorState
            message={error}
            onRetry={() => activeSearch ? fetchSearchResults(activeSearch) : fetchHighlights()}
          />
        ) : clubs.length === 0 ? (
          <EmptyState
            title={activeSearch ? 'No matching clubs found' : 'No student clubs listed yet'}
            description={
              activeSearch
                ? 'Try another search term or clear your search to see popular clubs.'
                : 'Student clubs directory will appear here once clubs are published.'
            }
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '18px',
            }}
          >
            {clubs.map((club) => {
              const clubId = club._id || club.id;
              return (
                <div
                  key={clubId}
                  style={{
                    background: '#fff',
                    borderRadius: '10px',
                    border: '1px solid #e5e7eb',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 10px rgb(0 0 0 / 3%)',
                  }}
                >
                  <div>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        background: '#f5f6f8',
                        color: '#374151',
                        fontSize: '12px',
                        fontWeight: 600,
                        marginBottom: '10px',
                      }}
                    >
                      {club.category || 'Student Club'}
                    </span>
                    <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: '#111827' }}>
                      {club.name}
                    </h3>
                    <p
                      style={{
                        margin: '0 0 16px',
                        fontSize: '13px',
                        color: '#6b7280',
                        lineHeight: 1.5,
                      }}
                    >
                      {club.description?.slice(0, 110) || 'Active university student organization.'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Link
                      to={`/clubs/${clubId}`}
                      style={{
                        flex: 1,
                        textAlign: 'center',
                        textDecoration: 'none',
                        padding: '9px 12px',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                        background: '#fff',
                        color: '#111827',
                        fontWeight: 600,
                        fontSize: '13px',
                      }}
                    >
                      View Club
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleProtectedAction(`/clubs/${clubId}`)}
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: '6px',
                        border: 'none',
                        background: '#111827',
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      {loggedIn ? 'Join Club' : 'Sign in to Join'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default Landing;