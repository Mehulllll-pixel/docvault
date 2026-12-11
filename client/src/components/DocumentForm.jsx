import { useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { ALLOWED_TYPES, CATEGORIES, MAX_SIZE } from '../constants';

// doc = null -> "upload new", doc = object -> "edit existing"
export default function DocumentForm({ doc, onClose, onSaved }) {
  const isEdit = Boolean(doc);
  const [form, setForm] = useState({
    title: doc?.title || '',
    category: doc?.category || 'Other',
    description: doc?.description || '',
    tags: doc?.tags?.join(', ') || '',
    expiryDate: doc?.expiryDate ? doc.expiryDate.slice(0, 10) : '',
  });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onFile = (e) => {
    const f = e.target.files[0];
    setError('');
    if (!f) return setFile(null);
    if (!ALLOWED_TYPES.includes(f.type)) { e.target.value = ''; return setError('Only PDF, JPG, PNG or WEBP files are allowed'); }
    if (f.size > MAX_SIZE) { e.target.value = ''; return setError('File is too large (max 10 MB)'); }
    setFile(f);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Title is required');
    if (!isEdit && !file) return setError('Please choose a file to upload');

    // Files must be sent as multipart/form-data, not JSON
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    if (file) data.append('file', file);

    setBusy(true);
    setError('');
    try {
      if (isEdit) await api.put(`/documents/${doc._id}`, data);
      else await api.post('/documents', data);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <form className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={onSubmit}>
        <h2>{isEdit ? 'Edit document' : 'Upload document'}</h2>

        <label>Title *</label>
        <input name="title" value={form.title} onChange={onChange} maxLength={100} placeholder="e.g. Passport" />

        <label>Category</label>
        <select name="category" value={form.category} onChange={onChange}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>

        <label>Description</label>
        <textarea name="description" value={form.description} onChange={onChange} maxLength={500} rows={2} />

        <label>Tags (comma separated)</label>
        <input name="tags" value={form.tags} onChange={onChange} placeholder="travel, id" />

        <label>Expiry date</label>
        <input type="date" name="expiryDate" value={form.expiryDate} onChange={onChange} />

        <label>{isEdit ? 'Replace file (optional)' : 'File *'} — PDF/JPG/PNG/WEBP, max 10 MB</label>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={onFile} />

        {error && <div className="error">{error}</div>}

        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}