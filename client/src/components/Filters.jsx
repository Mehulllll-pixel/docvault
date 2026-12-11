import { ClockIcon, FolderIcon, ListIcon, SearchIcon } from './Icons';

export default function Filters({ filters, setFilters }) {
  const update = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  return (
    <div className="toolbar">
      <div className="tabs">
        <button type="button" className={`tab ${!filters.expiring ? 'active' : ''}`}
          onClick={() => update('expiring', false)}>
          <ListIcon width={15} height={15} /> All files
        </button>
        <button type="button" className={`tab ${filters.expiring ? 'active' : ''}`}
          onClick={() => update('expiring', true)}>
          <ClockIcon width={15} height={15} /> Expiring soon
        </button>
        {filters.category && (
          <button type="button" className="tab active" onClick={() => update('category', '')}
            title="Clear folder filter">
            <FolderIcon width={15} height={15} /> {filters.category} ✕
          </button>
        )}
      </div>

      <div className="toolbar-right">
        <div className="search">
          <SearchIcon width={15} height={15} />
          <input placeholder="Search files…" value={filters.search}
            onChange={(e) => update('search', e.target.value)} />
        </div>
        <select value={filters.sort} onChange={(e) => update('sort', e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option>
          <option value="expiry">Expiry date</option>
        </select>
      </div>
    </div>
  );
}