import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getOrganizerDashboard } from "../api";
import Loading from "../components/Loading";
import ErrorState from "../components/ErrorState";
import "../styles/ui.css";
import "../styles/student-portal.css";
import "../styles/timeline.css";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STATUSES = ["published", "draft", "completed", "cancelled"];
const MAX_VISIBLE_CHIPS = 3;

/** "14:30" or "2:30 PM" -> minutes since midnight (null if unparseable). */
function toMinutes(value) {
  if (!value) return null;
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;
  return hours * 60 + Number(match[2]);
}

function formatTime(minutes) {
  if (minutes === null) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  const display = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${display} ${suffix}` : `${display}:${String(m).padStart(2, "0")} ${suffix}`;
}

/**
 * Event dates are saved as midnight UTC (from a YYYY-MM-DD input),
 * so read the UTC parts to avoid shifting to the previous day in some timezones.
 */
function dateKeyOfEvent(ev) {
  if (!ev.date) return null;
  const d = new Date(ev.date);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
}

const dateKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** All days shown in the month grid, starting on Sunday, including faded days from the neighbouring months. */
function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((first.getDay() + daysInMonth) / 7);

  return Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { date: d, inMonth: d.getMonth() === month };
  });
}

export default function OrganizerTimeline() {
  const navigate = useNavigate();
  const today = new Date();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [expandedDay, setExpandedDay] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getOrganizerDashboard();
      const upcoming = Array.isArray(data?.upcoming) ? data.upcoming : [];
      const past = Array.isArray(data?.past) ? data.past : [];
      setEvents([...upcoming, ...past]);
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Failed to load your events.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // { "2026-11-7": [events sorted by start time] }
  const eventsByDay = useMemo(() => {
    const map = {};
    events.forEach((ev) => {
      const key = dateKeyOfEvent(ev);
      if (!key) return;
      (map[key] = map[key] || []).push({
        ...ev,
        id: ev._id || ev.id,
        start: toMinutes(ev.startTime),
        end: toMinutes(ev.endTime),
      });
    });
    Object.values(map).forEach((list) => list.sort((a, b) => (a.start ?? 0) - (b.start ?? 0)));
    return map;
  }, [events]);

  const days = useMemo(() => buildMonthGrid(view.year, view.month), [view]);

  const monthCount = days.reduce(
    (n, { date, inMonth }) => n + (inMonth ? (eventsByDay[dateKey(date)] || []).length : 0),
    0
  );

  const isCurrentMonth = view.year === today.getFullYear() && view.month === today.getMonth();
  const todayKey = dateKey(today);

  const goToMonth = (offset) => {
    const next = new Date(view.year, view.month + offset, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
    setExpandedDay(null);
  };

  const goToToday = () => {
    setView({ year: today.getFullYear(), month: today.getMonth() });
    setExpandedDay(null);
  };

  return (
    <main className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Event Timeline</h1>
            <p className="portal-subtitle">See all your events for the month at a glance.</p>
          </div>
          <div className="actions-row">
            <Link to="/organizer" className="btn btn--outline">
              ← Dashboard
            </Link>
            <Link to="/organizer/events/new" className="btn btn--primary">
              + Create Event
            </Link>
          </div>
        </header>

        {loading ? (
          <Loading message="Loading your events…" />
        ) : error ? (
          <ErrorState message={error} onRetry={loadEvents} />
        ) : (
          <section className="cal" aria-label={`${MONTHS[view.month]} ${view.year}`}>
            <div className="cal__header">
              <div>
                <h2 className="cal__title">
                  {MONTHS[view.month]} {view.year}
                </h2>
                <p className="cal__count">
                  {monthCount === 0
                    ? "No events this month"
                    : `${monthCount} event${monthCount === 1 ? "" : "s"} this month`}
                </p>
              </div>

              <div className="cal__nav">
                <button
                  type="button"
                  className="cal__nav-btn"
                  onClick={() => goToMonth(-1)}
                  aria-label="Previous month"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="cal__today"
                  onClick={goToToday}
                  disabled={isCurrentMonth}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="cal__nav-btn"
                  onClick={() => goToMonth(1)}
                  aria-label="Next month"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="cal__weekdays" aria-hidden="true">
              {WEEKDAYS.map((d) => (
                <div key={d} className="cal__weekday">
                  {d}
                </div>
              ))}
            </div>

            <div className="cal__grid">
              {days.map(({ date, inMonth }) => {
                const key = dateKey(date);
                const dayEvents = eventsByDay[key] || [];
                const isToday = key === todayKey;
                const expanded = expandedDay === key;
                const visible = expanded ? dayEvents : dayEvents.slice(0, MAX_VISIBLE_CHIPS);
                const hidden = dayEvents.length - visible.length;

                return (
                  <div
                    key={key}
                    className={`cal__day${inMonth ? "" : " cal__day--outside"}${
                      isToday ? " cal__day--today" : ""
                    }`}
                  >
                    <span className="cal__date">{date.getDate()}</span>

                    {inMonth && dayEvents.length > 0 && (
                      <div className="cal__events">
                        {visible.map((ev) => {
                          const time = formatTime(ev.start);
                          return (
                            <Link
                              key={ev.id}
                              to={`/organizer/events/${ev.id}`}
                              className={`cal-chip cal-chip--${ev.status || "draft"}`}
                              title={`${ev.title}\n${time}${ev.end !== null ? ` – ${formatTime(ev.end)}` : ""}${
                                ev.location ? `\n${ev.location}` : ""
                              }\nStatus: ${ev.status}`}
                            >
                              {time && <span className="cal-chip__time">{time}</span>}
                              <span className="cal-chip__title">{ev.title}</span>
                            </Link>
                          );
                        })}

                        {(hidden > 0 || expanded) && dayEvents.length > MAX_VISIBLE_CHIPS && (
                          <button
                            type="button"
                            className="cal__more"
                            onClick={() => setExpandedDay(expanded ? null : key)}
                          >
                            {expanded ? "Show less" : `+${hidden} more`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="cal__legend">
              {STATUSES.map((s) => (
                <span key={s} className="cal__legend-item">
                  <span className={`cal__swatch cal-chip--${s}`} />
                  {s}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
