import React from 'react';
import { Link } from 'react-router-dom';

function EmptyState({ title = 'No items found', description, actionLabel, actionTo }) {
  return (
    <div className="state">
      <span className="state__icon" aria-hidden="true">○</span>
      <h3 className="state__title">{title}</h3>
      {description && <p className="state__text">{description}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn btn--primary btn--sm">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export default EmptyState;
