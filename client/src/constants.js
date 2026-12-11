export const CATEGORIES = ['Identity', 'Education', 'Finance', 'Medical',
  'Property', 'Vehicle', 'Insurance', 'Other'];

export const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const MAX_SIZE = 10 * 1024 * 1024; // 10 MB, same limit as the backend

export function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Returns { label, type } describing a document's expiry state
export function expiryStatus(expiryDate) {
  if (!expiryDate) return { label: 'No expiry', type: 'none' };
  const days = Math.ceil((new Date(expiryDate) - new Date()) / 86400000);
  if (days < 0) return { label: `Expired ${-days} day(s) ago`, type: 'expired' };
  if (days <= 30) return { label: `Expires in ${days} day(s)`, type: 'soon' };
  return { label: `Valid till ${new Date(expiryDate).toLocaleDateString()}`, type: 'ok' };
}