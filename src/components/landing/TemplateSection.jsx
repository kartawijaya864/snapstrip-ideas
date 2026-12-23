import { ArrowUpRight, Check } from 'lucide-react';
import { getTemplate, templates } from '../../data/templates.js';
import StripCanvas from '../common/StripCanvas.jsx';

export default function TemplateSection({ selected, onSelect, onUse }) {
  const current = getTemplate(selected);

  return (
    <section className="template-section" id="templates">
      <div className="section-heading">
        <div>
          <span className="section-kicker">02 / FIND YOUR VIBE</span>
          <h2>Choose your mood.</h2>
        </div>
        <p className="section-aside">Three worlds — each with its own frames, patterns and details.</p>
      </div>

      <div className="template-grid" role="radiogroup" aria-label="Choose a template">
        {templates.map((t) => {
          const active = selected === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`template-card${active ? ' selected' : ''}`}
              onClick={() => onSelect(t.id)}
            >
              <div className="template-preview" style={{ background: t.stage }}>
                <StripCanvas sample templateId={t.id} scale={0.3} label={`${t.name} template preview`} />
                {active && (
                  <div className="selected-badge">
                    <Check size={14} aria-hidden="true" />
                    Selected
                  </div>
                )}
              </div>

              <div className="template-info">
                <div>
                  <h3>{t.name}</h3>
                  <p>{t.description}</p>
                </div>
                <span className="template-number">{t.number}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="template-selection">
        <div className="selection-message">
          <div className="selection-icon">
            <Check size={18} aria-hidden="true" />
          </div>
          <div>
            <span>YOUR TEMPLATE</span>
            <h3>{current.name}</h3>
          </div>
        </div>

        <button type="button" className="selection-button" onClick={() => onUse(selected)}>
          Use This Template
          <ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
