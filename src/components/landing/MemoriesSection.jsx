import { useState } from 'react';
import { FolderOpen, Trash2 } from 'lucide-react';
import { getTemplate } from '../../data/templates.js';
import { useMemories } from '../../hooks/useMemories.js';
import { useObjectUrl } from '../../hooks/useObjectUrl.js';
import { useToast } from '../../hooks/useToast.jsx';

function MemoryCard({ memory, onOpen, onDelete }) {
  const url = useObjectUrl(memory.thumb);
  const [confirming, setConfirming] = useState(false);
  const template = getTemplate(memory.templateId);

  return (
    <article className="memory-card">
      <div className="memory-thumb" style={{ background: template.stage }}>
        {url && <img src={url} alt={`Saved strip: ${memory.caption || template.name}`} loading="lazy" decoding="async" />}
      </div>
      <div className="memory-meta">
        <strong>{template.name}</strong>
        <span>{memory.dateText}</span>
      </div>
      <div className="memory-actions">
        <button type="button" onClick={() => onOpen(memory.id)}>
          <FolderOpen size={14} aria-hidden="true" /> Open
        </button>
        {confirming ? (
          <>
            <button type="button" className="danger" onClick={() => onDelete(memory.id)}>Confirm</button>
            <button type="button" onClick={() => setConfirming(false)}>Cancel</button>
          </>
        ) : (
          <button type="button" aria-label="Delete memory" onClick={() => setConfirming(true)}>
            <Trash2 size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}

export default function MemoriesSection({ onOpen, onStart }) {
  const { items, hasMore, loading, unavailable, loadMore, remove } = useMemories();
  const { notify } = useToast();

  async function handleDelete(id) {
    try {
      await remove(id);
      notify('Memory deleted.', 'success');
    } catch {
      notify('Could not delete that memory.', 'error');
    }
  }

  return (
    <section className="gallery-section" id="gallery">
      <div className="gallery-heading">
        <span className="section-kicker">03 / YOUR MEMORIES</span>
        <h2>
          Every photo tells
          <br />
          <span>a little story.</span>
        </h2>
        <p>Strips you save are kept privately on this device — no account, no upload.</p>
      </div>

      {loading ? (
        <p className="gallery-empty">Loading your memories…</p>
      ) : items.length > 0 ? (
        <>
          <div className="memory-grid">
            {items.map((m) => (
              <MemoryCard key={m.id} memory={m} onOpen={onOpen} onDelete={handleDelete} />
            ))}
          </div>
          {hasMore && (
            <button type="button" className="ghost-button load-more" onClick={loadMore}>
              Load more
            </button>
          )}
        </>
      ) : (
        <div className="gallery-decoration">
          <div className="gallery-card gallery-card-one">
            <span>MEMORY NO. 001</span>
            <div aria-hidden="true">✳</div>
            <p>Made with love.</p>
          </div>
          <div className="gallery-card gallery-card-two">
            <div aria-hidden="true">♡</div>
            <span>KEEP THIS MOMENT</span>
          </div>
          <div className="gallery-card gallery-card-three">
            <span>SNAPSTRIP</span>
            <div aria-hidden="true">✦</div>
            <p>Little moments.</p>
          </div>
          <p className="gallery-empty">
            {unavailable
              ? 'Saving memories is not available in this browser (private mode?).'
              : 'Nothing saved yet — make your first strip and it will show up here.'}
          </p>
          <button type="button" className="ghost-button" onClick={() => onStart()}>Make your first strip</button>
        </div>
      )}
    </section>
  );
}
