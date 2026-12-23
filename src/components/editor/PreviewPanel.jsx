import { Download, Heart, LoaderCircle, Save } from 'lucide-react';
import { getTemplate } from '../../data/templates.js';
import StripCanvas from '../common/StripCanvas.jsx';

export default function PreviewPanel({ state, exporting, saving, draftSavedAt, activeMemoryId, onDownload, onSave }) {
  const template = getTemplate(state.templateId);

  return (
    <div className="preview-panel">
      <div className="preview-heading">
        <div>
          <span className="section-kicker">LIVE PREVIEW</span>
          <h2>Your photostrip</h2>
        </div>
        <span className="preview-status">
          <span aria-hidden="true"></span>
          {activeMemoryId ? 'EDITING MEMORY' : draftSavedAt ? 'DRAFT SAVED' : 'LIVE'}
        </span>
      </div>

      <div className="preview-stage" style={{ background: template.stage }}>
        <StripCanvas
          className="preview-canvas"
          templateId={state.templateId}
          photos={state.photos}
          views={state.views}
          caption={state.caption}
          dateText={state.dateText}
          fit={state.fit}
          label={`Preview of your photostrip in the ${template.name} template`}
        />
      </div>

      <p className="wysiwyg-note">What you see here is exactly what gets saved — same renderer, larger size.</p>

      <div className="preview-footer">
        <div>
          <Heart size={16} color="#d95743" aria-hidden="true" />
          <span>Made for memories, not perfection.</span>
        </div>

        <div className="preview-actions">
          <button type="button" className="ghost-button" onClick={onSave} disabled={saving}>
            {saving ? <LoaderCircle className="spin" size={15} /> : <Save size={15} />}
            {activeMemoryId ? 'Update memory' : 'Save to memories'}
          </button>
          <button type="button" className="preview-download" onClick={onDownload} disabled={exporting}>
            {exporting ? <LoaderCircle className="spin" size={15} /> : <Download size={15} />}
            {exporting ? 'Preparing…' : 'Download PNG'}
          </button>
        </div>
      </div>
    </div>
  );
}
