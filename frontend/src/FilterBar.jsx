import { motion } from 'framer-motion';
import { Search, X } from 'lucide-react';

const filters = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Active' },
  { id: 'completed', label: 'Completed' },
];

const spring = { type: 'spring', stiffness: 420, damping: 32 };

export default function FilterBar({
  value,
  onChange,
  filter,
  onFilterChange,
  counts,
  searchRef,
  busy,
}) {
  return (
    <div className="list-toolbar">
      <div className="filter-tabs" role="group" aria-label="Filter tasks">
        {filters.map(({ id, label }) => (
          <button
            type="button"
            className={`filter-tab ${filter === id ? 'is-selected' : ''}`}
            aria-pressed={filter === id}
            key={id}
            onClick={() => onFilterChange(id)}
            disabled={busy}
          >
            {filter === id && (
              <motion.span
                className="filter-pill"
                layoutId="myday-filter-pill"
                transition={spring}
                aria-hidden="true"
              />
            )}
            <span className="filter-label">{label}</span>
            <span className="filter-count">{counts[id]}</span>
          </button>
        ))}
      </div>
      <label className="list-search">
        <Search size={15} strokeWidth={1.75} aria-hidden="true" />
        <span className="sr-only">Search tasks</span>
        <input
          ref={searchRef}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Search"
        />
        {value ? (
          <button type="button" className="search-clear" onClick={() => onChange('')} aria-label="Clear search">
            <X size={13} strokeWidth={1.75} />
          </button>
        ) : (
          <kbd className="search-shortcut">/</kbd>
        )}
      </label>
    </div>
  );
}
