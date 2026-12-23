import { Check } from 'lucide-react';
import { templates } from '../../data/templates.js';
import StripCanvas from '../common/StripCanvas.jsx';

export default function TemplatePicker({ value, onChange }) {
  return (
    <div className="editor-templates" role="radiogroup" aria-label="Strip template">
      {templates.map((t) => {
        const active = value === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={active}
            className={`editor-template${active ? ' active' : ''}`}
            onClick={() => onChange(t.id)}
          >
            <span className="template-thumb" style={{ background: t.stage }}>
              <StripCanvas sample templateId={t.id} scale={0.12} label="" />
            </span>
            <span className="editor-template-text">
              <span className="editor-template-name">{t.name}</span>
              <small>{t.blurb}</small>
            </span>
            {active && <Check size={16} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
