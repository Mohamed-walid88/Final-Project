import "../styles/student-portal.css";

export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((number) => number >= 1 && number <= totalPages)
    .sort((left, right) => left - right);
  const pageItems = pages.flatMap((number, index) => {
    const previous = pages[index - 1];
    return [
      ...(previous && number - previous > 1
        ? [{ type: "ellipsis", key: `ellipsis-${previous}-${number}` }]
        : []),
      { type: "page", number },
    ];
  });

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="button button--secondary btn-inline"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </button>
      <div className="pagination__pages" aria-label="Page numbers">
        {pageItems.map((item) => item.type === "ellipsis" ? (
          <span key={item.key} className="pagination__ellipsis" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item.number}
            type="button"
            className={`pagination__page${item.number === page ? " pagination__page--active" : ""}`}
            aria-label={`Page ${item.number}`}
            aria-current={item.number === page ? "page" : undefined}
            onClick={() => onPageChange(item.number)}
          >
            {item.number}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="button button--secondary btn-inline"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}
