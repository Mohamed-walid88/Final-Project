import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isLoggedIn, listClubs, listEvents } from '../api';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import '../styles/landing.css';

/**
 * Finished events (date before today), newest first, with their average rating.
 * Never throws: if it fails, the home page simply hides the section.
 */
async function fetchPastEvents(filters) {
  try {
    const res = await listEvents({ ...filters, past: true });
    const list = Array.isArray(res) ? res : res?.events || [];
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    // Safety net: only keep events that really are in the past
    return list.filter((ev) => ev.date && new Date(ev.date) < startOfToday);
  } catch {
    return [];
  }
}

function formatEventDate(date) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function Landing() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [pastEvents, setPastEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loggedIn = isLoggedIn();

  const fetchHighlights = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [eventsRes, clubsRes, pastList] = await Promise.all([
        listEvents({ limit: 3 }),
        listClubs({ limit: 3 }),
        fetchPastEvents({ limit: 3 }),
      ]);

      const eventList = Array.isArray(eventsRes) ? eventsRes : eventsRes?.events || [];
      const clubList = Array.isArray(clubsRes) ? clubsRes : clubsRes?.clubs || [];

      setEvents(eventList.slice(0, 3));
      setClubs(clubList.slice(0, 3));
      setPastEvents(pastList.slice(0, 3));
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
      const [eventsRes, clubsRes, pastList] = await Promise.all([
        listEvents({ q: query, limit: 50 }),
        listClubs({ search: query }),
        fetchPastEvents({ q: query, limit: 6 }),
      ]);

      const eventList = Array.isArray(eventsRes) ? eventsRes : eventsRes?.events || [];
      const clubList = Array.isArray(clubsRes) ? clubsRes : clubsRes?.clubs || [];
      setEvents(eventList);
      setClubs(clubList);
      setPastEvents(pastList);
    } catch (err) {
      setEvents([]);
      setClubs([]);
      setPastEvents([]);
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

  const sectionSubtitle = (fallback) =>
    activeSearch ? `Search results for "${activeSearch}"` : fallback;

  const retry = () => (activeSearch ? fetchSearchResults(activeSearch) : fetchHighlights());

  return (
    <div>
      {/* 1. Hero */}
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__content">
            <span className="hero__eyebrow">
              <span className="hero__eyebrow-dot" aria-hidden="true" />
              Campus life, all in one place
            </span>

            <h1 className="hero__title">
              Find your next <span className="hero__highlight">campus event</span> and the
              clubs that fit you.
            </h1>

            <p className="hero__lead">
              Browse workshops, talks, and student clubs freely. Create a student account to
              reserve seats, join clubs, and keep your schedule in one place.
            </p>

            <form onSubmit={handleQuickSearch} className="hero-search" role="search">
              <span className="hero-search__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by event, instructor, category, or club"
                aria-label="Search events and clubs"
                className="hero-search__input"
              />
              {activeSearch && (
                <button type="button" onClick={handleClearSearch} className="btn btn--ghost">
                  Clear
                </button>
              )}
              <button type="submit" className="btn btn--primary">
                Search
              </button>
            </form>

            <div className="hero__actions">
              <Link to="/events" className="btn btn--lg btn--primary">
                Browse all events
              </Link>
              <Link to="/clubs" className="btn btn--lg btn--outline">
                Explore clubs
              </Link>
              {!loggedIn && (
                <Link to="/register" className="hero__signup">
                  New here? Create a student account →
                </Link>
              )}
            </div>
          </div>

          <aside className="hero-steps" aria-label="How UniEvents works">
            <p className="hero-steps__label">How it works</p>
            <ol className="hero-steps__list">
              <li className="hero-step">
                <span className="hero-step__num">1</span>
                <div>
                  <h3 className="hero-step__title">Discover</h3>
                  <p className="hero-step__text">
                    Browse upcoming workshops, talks, and campus activities.
                  </p>
                </div>
              </li>
              <li className="hero-step">
                <span className="hero-step__num">2</span>
                <div>
                  <h3 className="hero-step__title">Reserve your seat</h3>
                  <p className="hero-step__text">
                    Add events to your basket and register before seats run out.
                  </p>
                </div>
              </li>
              <li className="hero-step">
                <span className="hero-step__num">3</span>
                <div>
                  <h3 className="hero-step__title">Join clubs</h3>
                  <p className="hero-step__text">
                    Follow student clubs and review the events you attended.
                  </p>
                </div>
              </li>
            </ol>
          </aside>
        </div>
      </section>

      {/* 2. Featured upcoming events */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>{activeSearch ? 'Matching Upcoming Events' : 'Featured Upcoming Events'}</h2>
              <p>{sectionSubtitle('Workshops, talks, and campus activities open for registration')}</p>
            </div>
            <Link to="/events" className="link-arrow">
              View all →
            </Link>
          </div>

          {loading ? (
            <Loading message="Loading upcoming events…" />
          ) : error ? (
            <ErrorState message={error} onRetry={retry} />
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
            <div className="grid-auto">
              {events.map((ev) => {
                const eventId = ev._id || ev.id;
                return (
                  <article key={eventId} className="card card--interactive highlight-card">
                    <span className="chip chip--accent highlight-card__chip">
                      {ev.category || 'Campus Event'}
                    </span>
                    <h3 className="highlight-card__title">{ev.title}</h3>
                    <p className="highlight-card__desc">
                      {ev.description || 'Join this campus activity to learn and connect.'}
                    </p>

                    <div className="highlight-card__meta">
                      <span>📍 {ev.location || 'Main Campus'}</span>
                      <span>📅 {ev.date ? new Date(ev.date).toLocaleDateString() : 'Upcoming'}</span>
                    </div>

                    <div className="highlight-card__actions">
                      <Link to={`/events/${eventId}`} className="btn btn--outline">
                        Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleProtectedAction(`/events/${eventId}`)}
                        className="btn btn--primary"
                      >
                        {loggedIn ? 'Register' : 'Sign in to Register'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. Past (completed) events: hidden when there are none */}
      {!loading && !error && pastEvents.length > 0 && (
        <section className="section past-section">
          <div className="container">
            <div className="section-head">
              <div>
                <h2>{activeSearch ? 'Matching Past Events' : 'Recently Completed Events'}</h2>
                <p>{sectionSubtitle('Catch up on what happened on campus and how attendees rated it')}</p>
              </div>
            </div>

            <div className="grid-auto">
              {pastEvents.map((ev) => {
                const eventId = ev._id || ev.id;
                const attendees = Number(ev.registeredCount || 0);
                const rating = ev.averageRating;
                return (
                  <article key={eventId} className="card card--interactive highlight-card past-card">
                    <div className="past-card__top">
                      <span className="chip">{ev.category || 'Campus Event'}</span>
                      <span className="past-card__done">✓ Completed</span>
                    </div>

                    <h3 className="highlight-card__title">{ev.title}</h3>
                    <p className="highlight-card__desc">
                      {ev.description || 'This campus activity has already taken place.'}
                    </p>

                    <div className="past-card__stats">
                      <span className="past-card__rating">
                        {rating ? (
                          <>
                            <span className="past-card__star" aria-hidden="true">★</span>
                            <strong>{rating.toFixed(1)}</strong>
                            <span className="past-card__muted">
                              ({ev.reviewCount} review{ev.reviewCount === 1 ? '' : 's'})
                            </span>
                          </>
                        ) : (
                          <span className="past-card__muted">No reviews yet</span>
                        )}
                      </span>
                      {attendees > 0 && (
                        <span className="past-card__muted">
                          {attendees} attendee{attendees === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>

                    <div className="highlight-card__meta">
                      <span>📍 {ev.location || 'Main Campus'}</span>
                      <span>📅 {formatEventDate(ev.date)}</span>
                    </div>

                    <div className="highlight-card__actions">
                      <Link to={`/events/${eventId}`} className="btn btn--outline">
                        View recap
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4. Popular student clubs */}
      <section className="section landing-section--clubs">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>{activeSearch ? 'Matching Student Clubs' : 'Popular Student Clubs'}</h2>
              <p>{sectionSubtitle('Connect with student organizations matching your interests')}</p>
            </div>
            <Link to="/clubs" className="link-arrow">
              All clubs →
            </Link>
          </div>

          {loading ? (
            <Loading message="Loading clubs…" />
          ) : error ? (
            <ErrorState message={error} onRetry={retry} />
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
            <div className="grid-auto">
              {clubs.map((club) => {
                const clubId = club._id || club.id;
                return (
                  <article key={clubId} className="card card--interactive highlight-card">
                    <span className="chip highlight-card__chip">{club.category || 'Student Club'}</span>
                    <h3 className="highlight-card__title">{club.name}</h3>
                    <p className="highlight-card__desc">
                      {club.description || 'Active university student organization.'}
                    </p>

                    <div className="highlight-card__actions">
                      <Link to={`/clubs/${clubId}`} className="btn btn--outline">
                        View Club
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleProtectedAction(`/clubs/${clubId}`)}
                        className="btn btn--dark"
                      >
                        {loggedIn ? 'Join Club' : 'Sign in to Join'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default Landing;
