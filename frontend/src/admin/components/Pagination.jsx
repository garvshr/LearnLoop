import React from "react";
import Icon from "../icons.jsx";

const PAGE_SIZES = [5, 10, 20];

export default function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
  disabled = false,
}) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="admin-pagination">
      <p className="admin-pagination-info">
        {total === 0
          ? "No results"
          : `Showing ${start}–${end} of ${total}`}
      </p>

      <div className="admin-pagination-controls">
        <label className="admin-pagination-size">
          <span>Rows</span>
          <select
            className="admin-select admin-select-sm"
            value={limit}
            onChange={(event) => onLimitChange(Number(event.target.value))}
            disabled={disabled}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <div className="admin-pager">
          <button
            type="button"
            className="admin-pager-btn"
            onClick={() => onPageChange(page - 1)}
            disabled={disabled || page <= 1}
            aria-label="Previous page"
          >
            <Icon name="chevronLeft" size={16} />
          </button>

          <span className="admin-pager-label">
            Page {totalPages === 0 ? 0 : page} of {totalPages}
          </span>

          <button
            type="button"
            className="admin-pager-btn"
            onClick={() => onPageChange(page + 1)}
            disabled={disabled || page >= totalPages}
            aria-label="Next page"
          >
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
