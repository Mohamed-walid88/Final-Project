import React, { useCallback, useEffect, useState } from 'react';
import { listModerationItems, moderateItem } from '../api';
import { Alert } from '../components/ui';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import '../styles/ui.css';
import '../styles/student-portal.css';
import '../styles/admin.css';

const TABS = [
  { key: 'clubs', label: 'Clubs' },
  { key: 'events', label: 'Events' },
  { key: 'reviews', label: 'Reviews' },
];

function AdminModeration() {
  const [activeTab, setActiveTab] = useState('clubs');
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const data = await listModerationItems(activeTab);
      const list = Array.isArray(data)
        ? data
        : data?.[activeTab] || data?.items || [];
      setItems(list);
    } catch (err) {
      setError(err.message || `Unable to load ${activeTab} for moderation.`);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  const filteredItems = items.filter((item) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    const searchable = activeTab === 'clubs'
      ? `${item.name || ''} ${item.description || ''} ${item.category || ''}`
      : activeTab === 'events'
        ? `${item.title || ''} ${item.location || ''} ${item.category || ''}`
        : `${item.comment || ''} ${item.user?.name || ''} ${item.event?.title || ''}`;
    return searchable.toLowerCase().includes(query);
  });

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleModerate = async (itemId, changes, successMsg) => {
    setError('');
    setNotice('');
    setBusyId(itemId);
    try {
      await moderateItem(activeTab, itemId, changes);
      setItems((prev) =>
        prev.map((item) => ((item._id || item.id) === itemId ? { ...item, ...changes } : item))
      );
      setNotice(successMsg);
    } catch (err) {
      setError(err.message || 'Moderation action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const renderRow = (item) => {
    const id = item._id || item.id;
    const isBusy = busyId === id;

    if (activeTab === 'clubs') {
      const active = item.isActive !== false;
      return (
        <div key={id} className="mod-row">
          <div className="mod-row__main">
            <div className="mod-row__title">
              {item.name}
              <span className={active ? 'pill pill--success' : 'pill pill--danger'}>
                {active ? 'Active' : 'Deactivated'}
              </span>
            </div>
            <p className="mod-row__desc">{item.description || 'No description provided.'}</p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              handleModerate(
                id,
                { isActive: !active },
                `Club ${!active ? 'activated' : 'deactivated'}.`
              )
            }
            className={`btn btn--sm ${active ? 'btn--danger' : 'btn--success'}`}
          >
            {isBusy ? 'Saving…' : active ? 'Deactivate Club' : 'Restore Club'}
          </button>
        </div>
      );
    }

    if (activeTab === 'events') {
      const isCancelled = item.status === 'cancelled';
      return (
        <div key={id} className="mod-row">
          <div className="mod-row__main">
            <div className="mod-row__title">
              {item.title}
              <span className={isCancelled ? 'pill pill--danger' : 'pill pill--neutral'}>
                {item.status || 'published'}
              </span>
            </div>
            <p className="mod-row__desc">
              {item.location || 'Campus'} •{' '}
              {item.date ? new Date(item.date).toLocaleDateString() : 'TBD'}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              handleModerate(
                id,
                { status: isCancelled ? 'published' : 'cancelled' },
                `Event status updated to ${isCancelled ? 'published' : 'cancelled'}.`
              )
            }
            className={`btn btn--sm ${isCancelled ? 'btn--success' : 'btn--danger'}`}
          >
            {isBusy ? 'Saving…' : isCancelled ? 'Republish Event' : 'Cancel / Hide Event'}
          </button>
        </div>
      );
    }

    // Reviews tab
    const isHidden = item.isHidden === true || item.status === 'hidden';
    return (
      <div key={id} className="mod-row">
        <div className="mod-row__main">
          <div className="mod-row__title">
            Rating: {item.rating}/5 {item.user?.name ? `by ${item.user.name}` : ''}
            {isHidden && <span className="pill pill--danger">Hidden</span>}
          </div>
          <p className="mod-row__desc">“{item.comment || 'No comment'}”</p>
        </div>
        <button
          type="button"
          disabled={isBusy}
          onClick={() =>
            handleModerate(id, { isHidden: !isHidden }, `Review ${!isHidden ? 'hidden' : 'restored'}.`)
          }
          className={`btn btn--sm ${isHidden ? 'btn--success' : 'btn--danger'}`}
        >
          {isBusy ? 'Saving…' : isHidden ? 'Show Review' : 'Hide Review'}
        </button>
      </div>
    );
  };

  return (
    <div className="portal-page">
      <div className="portal-container">
        <header className="portal-header">
          <div>
            <h1 className="portal-title">Content Moderation</h1>
            <p className="portal-subtitle">
              Review and moderate clubs, events, and student reviews across the platform
            </p>
          </div>
        </header>

        <div className="tabs" role="tablist" aria-label="Moderation content type">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className="tabs__tab"
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="toolbar">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder={`Search ${activeTab}…`}
            aria-label={`Search ${activeTab}`}
            className="input"
          />
        </div>

        <Alert>{error}</Alert>
        <Alert variant="info">{notice}</Alert>

        {loading ? (
          <Loading message={`Loading ${activeTab}…`} />
        ) : error && items.length === 0 ? (
          <ErrorState message={error} onRetry={fetchItems} />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title={`No ${activeTab} found`}
            description={`Try changing your search to find ${activeTab}.`}
          />
        ) : (
          <>
            <div className="mod-list">
              {filteredItems.slice((page - 1) * 5, page * 5).map(renderRow)}
            </div>
            <Pagination
              page={page}
              totalPages={Math.max(1, Math.ceil(filteredItems.length / 5))}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default AdminModeration;
