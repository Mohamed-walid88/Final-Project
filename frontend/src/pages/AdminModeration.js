import React, { useCallback, useEffect, useState } from 'react';
import { listModerationItems, moderateItem } from '../api';
import { Alert } from '../components/ui';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';

const TABS = [
  { key: 'clubs', label: 'Clubs' },
  { key: 'events', label: 'Events' },
  { key: 'reviews', label: 'Reviews' },
];

function AdminModeration() {
  const [activeTab, setActiveTab] = useState('clubs');
  const [items, setItems] = useState([]);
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

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '36px 24px 60px' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ margin: '0 0 6px', fontSize: '26px', color: '#111827' }}>
          Content Moderation
        </h1>
        <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
          Review and moderate clubs, events, and student reviews across the platform
        </p>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid #e5e7eb',
          marginBottom: '20px',
          paddingBottom: '10px',
        }}
      >
        {TABS.map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '8px 18px',
                borderRadius: '6px',
                border: isSelected ? 'none' : '1px solid #d1d5db',
                background: isSelected ? '#b83b00' : '#fff',
                color: isSelected ? '#fff' : '#374151',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <Alert>{error}</Alert>
      <Alert variant="info">{notice}</Alert>

      {loading ? (
        <Loading message={`Loading ${activeTab}…`} />
      ) : error && items.length === 0 ? (
        <ErrorState message={error} onRetry={fetchItems} />
      ) : items.length === 0 ? (
        <EmptyState
          title={`No ${activeTab} to moderate`}
          description={`There are currently no ${activeTab} requiring moderation review.`}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {items.map((item) => {
            const id = item._id || item.id;
            const isBusy = busyId === id;

            if (activeTab === 'clubs') {
              const active = item.isActive !== false;
              return (
                <div
                  key={id}
                  style={{
                    background: '#fff',
                    borderRadius: '10px',
                    padding: '18px 20px',
                    border: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '16px', color: '#111827' }}>
                      {item.name}{' '}
                      <span
                        style={{
                          marginLeft: '8px',
                          fontSize: '12px',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: active ? '#ecfdf5' : '#fef2f2',
                          color: active ? '#047857' : '#dc2626',
                        }}
                      >
                        {active ? 'Active' : 'Deactivated'}
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
                      {item.description || 'No description provided.'}
                    </div>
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
                    style={{
                      padding: '8px 14px',
                      borderRadius: '6px',
                      border: '1px solid #d1d5db',
                      background: active ? '#fef2f2' : '#ecfdf5',
                      color: active ? '#dc2626' : '#047857',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {isBusy ? 'Saving…' : active ? 'Deactivate Club' : 'Restore Club'}
                  </button>
                </div>
              );
            }

            if (activeTab === 'events') {
              const isCancelled = item.status === 'cancelled';
              return (
                <div
                  key={id}
                  style={{
                    background: '#fff',
                    borderRadius: '10px',
                    padding: '18px 20px',
                    border: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '16px', color: '#111827' }}>
                      {item.title}{' '}
                      <span
                        style={{
                          marginLeft: '8px',
                          fontSize: '12px',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: isCancelled ? '#fef2f2' : '#fff3ed',
                          color: isCancelled ? '#dc2626' : '#b83b00',
                        }}
                      >
                        {item.status || 'published'}
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
                      {item.location || 'Campus'} •{' '}
                      {item.date ? new Date(item.date).toLocaleDateString() : 'TBD'}
                    </div>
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
                    style={{
                      padding: '8px 14px',
                      borderRadius: '6px',
                      border: '1px solid #d1d5db',
                      background: isCancelled ? '#ecfdf5' : '#fef2f2',
                      color: isCancelled ? '#047857' : '#dc2626',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {isBusy ? 'Saving…' : isCancelled ? 'Republish Event' : 'Cancel / Hide Event'}
                  </button>
                </div>
              );
            }

            // Reviews tab
            const isHidden = item.isHidden === true || item.status === 'hidden';
            return (
              <div
                key={id}
                style={{
                  background: '#fff',
                  borderRadius: '10px',
                  padding: '18px 20px',
                  border: '1px solid #e5e7eb',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '15px', color: '#111827' }}>
                    Rating: {item.rating}/5{' '}
                    {item.user?.name ? `by ${item.user.name}` : ''}
                    {isHidden && (
                      <span
                        style={{
                          marginLeft: '8px',
                          fontSize: '12px',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: '#fef2f2',
                          color: '#dc2626',
                        }}
                      >
                        Hidden
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '13px', color: '#4b5563', marginTop: '4px' }}>
                    “{item.comment || 'No comment'}”
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    handleModerate(
                      id,
                      { isHidden: !isHidden },
                      `Review ${!isHidden ? 'hidden' : 'restored'}.`
                    )
                  }
                  style={{
                    padding: '8px 14px',
                    borderRadius: '6px',
                    border: '1px solid #d1d5db',
                    background: isHidden ? '#ecfdf5' : '#fef2f2',
                    color: isHidden ? '#047857' : '#dc2626',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isBusy ? 'Saving…' : isHidden ? 'Show Review' : 'Hide Review'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AdminModeration;