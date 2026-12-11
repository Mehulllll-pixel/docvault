import { expiryStatus, formatSize } from '../constants';
import { FileIcon, FolderIcon } from './Icons';

export default function DocumentCard({ doc, onView, onDownload, onEdit, onDelete }) {
  const status = expiryStatus(doc.expiryDate);
  const type = doc.file.mimeType === 'application/pdf' ? 'Pdf' : 'Image';
  const added = new Date(doc.createdAt).toLocaleDateString('en-US',
    { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <div className="file-row">
      <div className="file-main">
        <FileIcon className="file-icon" />
        <div className="file-text">
          <span className="file-title">{doc.title}</span>
          <span className="file-sub">
            {doc.file.originalName} · {formatSize(doc.file.size)}
            {doc.tags.length > 0 && ` · ${doc.tags.map((t) => `#${t}`).join(' ')}`}
          </span>
        </div>
      </div>

      <div className="file-meta">
        <span className="meta-folder"><FolderIcon width={14} height={14} /> {doc.category}</span>
        <span className="pill">{type}</span>
        <span className={`expiry ${status.type}`}>{status.label}</span>
        <span className="date">{added}</span>
      </div>

      <div className="file-actions">
        <button className="act" onClick={() => onView(doc)}>View</button>
        <button className="act" onClick={() => onDownload(doc)}>Download</button>
        <button className="act" onClick={() => onEdit(doc)}>Edit</button>
        <button className="act danger" onClick={() => onDelete(doc)}>Delete</button>
      </div>
    </div>
  );
}