import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatsBar from '../components/StatsBar';
import Filters from '../components/Filters';
import DocumentCard from '../components/DocumentCard';
import DocumentForm from '../components/DocumentForm';
import CategoryFolders from '../components/CategoryFolders';
import { ClockIcon, FileIcon, FolderIcon, LockIcon, PlusIcon } from '../components/Icons';

const DEFAULT_FILTERS = { search: '', category: '', sort: 'newest', expiring: false };

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [docs, setDocs] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formDoc, setFormDoc] = useState(undefined); // undefined = closed, null = new, object = edit

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort: filters.sort };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.category) params.category = filters.category;
      if (filters.expiring) params.expiring = 'true';

      const [list, s] = await Promise.all([
        api.get('/documents', { params }),
        api.get('/documents/stats'),
      ]);
      setDocs(list.data.data);
      setStats(s.data.data);
    } catch (err) {
      if (err.response?.status === 401) { localStorage.removeItem('token'); window.location.reload(); return; }
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Wait 300ms after typing before searching (debounce)
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  // Files are protected, so fetch them with the token and open as a blob
  const openFile = async (doc, download) => {
    try {
      const res = await api.get(`/documents/${doc._id}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      if (download) a.download = doc.file.originalName;
      else a.target = '_blank';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const remove = async (doc) => {
    if (!window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/documents/${doc._id}`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Clicking the selected folder again clears the filter
  const selectCategory = (cat) =>
    setFilters((f) => ({ ...f, category: f.category === cat ? '' : cat }));

  return (
    <div className="app">
      <nav className="nav">
        <div className="brand"><LockIcon /> DocVault</div>
        <div className="nav-right">
          <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
          <span>{user.name}</span>
          <button className="btn ghost" onClick={logout}>Log out</button>
        </div>
      </nav>

      <main className="page">
        <div className="page-icon"><FileIcon width={52} height={52} strokeWidth={1.5} /></div>
        <h1 className="page-title">Document Vault</h1>
        <StatsBar stats={stats} />

        <div className="top-grid">
          <section>
            <h2 className="section-title">Quick Actions</h2>
            <div className="quick">
              <button className="quick-btn" onClick={() => setFormDoc(null)}>
                <PlusIcon width={16} height={16} /> Upload document
              </button>
              <button className="quick-btn" onClick={() => setFilters((f) => ({ ...f, expiring: true }))}>
                <ClockIcon width={16} height={16} /> Expiring soon
              </button>
              <button className="quick-btn" onClick={() => setFilters(DEFAULT_FILTERS)}>
                <FolderIcon width={16} height={16} /> Show all files
              </button>
            </div>
          </section>

          <section>
            <h2 className="section-title">Folders</h2>
            <CategoryFolders stats={stats} selected={filters.category} onSelect={selectCategory} />
          </section>
        </div>

        <section>
          <h2 className="section-title">Files</h2>
          <Filters filters={filters} setFilters={setFilters} />

          {error && <div className="error">{error}</div>}

          {loading ? (
            <p className="muted center">Loading…</p>
          ) : docs.length === 0 ? (
            <div className="empty">
              <p>No documents found.</p>
              <button className="btn primary" onClick={() => setFormDoc(null)}>Upload a document</button>
            </div>
          ) : (
            <div className="file-list">
              {docs.map((d) => (
                <DocumentCard key={d._id} doc={d}
                  onView={(x) => openFile(x, false)}
                  onDownload={(x) => openFile(x, true)}
                  onEdit={setFormDoc}
                  onDelete={remove} />
              ))}
            </div>
          )}
        </section>
      </main>

      {formDoc !== undefined && (
        <DocumentForm doc={formDoc}
          onClose={() => setFormDoc(undefined)}
          onSaved={() => { setFormDoc(undefined); load(); }} />
      )}
    </div>
  );
}