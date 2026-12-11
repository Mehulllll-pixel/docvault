import { CATEGORIES } from '../constants';
import { FolderIcon } from './Icons';

// Each category is shown as a folder; clicking filters the file list
export default function CategoryFolders({ stats, selected, onSelect }) {
  return (
    <div className="folders">
      {CATEGORIES.map((cat) => {
        const count = stats?.byCategory?.[cat] ?? 0;
        return (
          <button key={cat} type="button"
            className={`folder ${selected === cat ? 'active' : ''}`}
            onClick={() => onSelect(cat)}>
            <div className="folder-top"><FolderIcon width={44} height={44} strokeWidth={2.2} /></div>
            <div className="folder-body">
              <div className="folder-name"><FolderIcon width={15} height={15} /> {cat}</div>
              <div className="folder-count">{count} {count === 1 ? 'item' : 'items'}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}