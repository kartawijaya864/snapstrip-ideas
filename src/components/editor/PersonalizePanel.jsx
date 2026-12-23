import { CalendarDays } from 'lucide-react';
import { MAX_CAPTION, MAX_DATE } from '../../lib/sanitize.js';

export default function PersonalizePanel({ caption, dateText, fit, onCaption, onDate, onToday, onFit }) {
  return (
    <>
      <label className="input-label" htmlFor="caption">
        Your Caption <span className="counter">{Array.from(caption).length}/{MAX_CAPTION}</span>
      </label>
      <input
        id="caption"
        className="editor-input"
        type="text"
        value={caption}
        maxLength={MAX_CAPTION}
        onChange={(e) => onCaption(e.target.value)}
        placeholder="Write something..."
        autoComplete="off"
      />

      <label className="input-label" htmlFor="date">Date</label>
      <div className="input-row">
        <input
          id="date"
          className="editor-input"
          type="text"
          value={dateText}
          maxLength={MAX_DATE}
          onChange={(e) => onDate(e.target.value)}
          placeholder="24 NOV 2026"
          autoComplete="off"
        />
        <button type="button" className="ghost-button" onClick={onToday}>
          <CalendarDays size={15} aria-hidden="true" /> Today
        </button>
      </div>

      <span className="input-label" id="fit-label">Photo fit</span>
      <div className="segmented" role="radiogroup" aria-labelledby="fit-label">
        {[
          ['cover', 'Fill frame'],
          ['contain', 'Show whole photo'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={fit === value}
            className={fit === value ? 'active' : ''}
            onClick={() => onFit(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
