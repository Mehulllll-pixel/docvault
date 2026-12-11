import { formatSize } from '../constants';

// Small summary line under the page title
export default function StatsBar({ stats }) {
  if (!stats) return null;
  return (
    <div className="summary">
      <span>{stats.total} documents</span>
      <span>{formatSize(stats.totalSize)} used</span>
      <span className="warn">{stats.expiringSoon} expiring in 30 days</span>
      <span className="danger">{stats.expired} expired</span>
    </div>
  );
}