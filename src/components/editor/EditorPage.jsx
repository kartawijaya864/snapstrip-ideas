import { useState } from 'react';
import { ArrowLeft, Download, LoaderCircle, RotateCcw, Save } from 'lucide-react';
import Logo from '../common/Logo.jsx';
import PhotoSlots from './PhotoSlots.jsx';
import TemplatePicker from './TemplatePicker.jsx';
import PersonalizePanel from './PersonalizePanel.jsx';
import PreviewPanel from './PreviewPanel.jsx';
import PhotoAdjuster from './PhotoAdjuster.jsx';
import CameraCapture from './CameraCapture.jsx';
import { useEditor } from '../../hooks/useEditor.js';
import { useToast } from '../../hooks/useToast.jsx';
import { downloadBlob, exportFilename, exportStripPng, makeThumbnail } from '../../lib/exportStrip.js';
import { saveMemory } from '../../lib/storage/db.js';

const SAVE_ERRORS = {
  limit: 'Your gallery is full. Delete a memory to save a new one.',
  quota: 'Not enough storage space on this device.',
};

export default function EditorPage({ templateId, memoryId, onExit }) {
  const { notify } = useToast();
  const { state, actions, ready, busy, activeMemoryId, setActiveMemoryId, draftSavedAt } = useEditor({
    templateId,
    memoryId,
    notify,
  });
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('edit'); // hanya berpengaruh di layar kecil
  const [cameraOpen, setCameraOpen] = useState(false);
  const [adjusting, setAdjusting] = useState(null); // index foto yang sedang diatur
  const photoCount = state.photos.filter(Boolean).length;
  const hasPhoto = photoCount > 0;

  function switchTab(next) {
    setTab(next);
    window.scrollTo({ top: 0 });
  }

  const freeSlots = state.photos.filter((p) => !p).length;

  function openCamera() {
    if (freeSlots === 0) {
      notify('All four frames are full. Remove a photo first to take a new one.', 'error');
      return;
    }
    setCameraOpen(true);
  }

  async function handleCapture(blob) {
    const result = await actions.addCapture(blob);
    if (result.error) notify(result.error, 'error');
    return result;
  }

  async function handleDownload() {
    if (!hasPhoto) {
      notify('Add at least one photo first.', 'error');
      return;
    }
    setExporting(true);
    try {
      const blob = await exportStripPng(state);
      downloadBlob(blob, exportFilename(state.templateId));
      notify('Your strip is downloading.', 'success');
    } catch {
      notify('Could not create the image. Please try again.', 'error');
    } finally {
      setExporting(false);
    }
  }

  async function handleSave() {
    if (!hasPhoto) {
      notify('Add at least one photo first.', 'error');
      return;
    }
    setSaving(true);
    try {
      const thumb = await makeThumbnail(state);
      const id = await saveMemory({
        id: activeMemoryId ?? undefined,
        templateId: state.templateId,
        caption: state.caption,
        dateText: state.dateText,
        fit: state.fit,
        views: state.views,
        photos: state.photos.map((p) => p?.blob ?? null),
        thumb,
      });
      setActiveMemoryId(id);
      notify(activeMemoryId ? 'Memory updated.' : 'Saved to your memories.', 'success');
    } catch (err) {
      notify(SAVE_ERRORS[err?.code] ?? 'Could not save on this device.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="editor-page">
      <header className="editor-navbar">
        <button type="button" className="back-button" onClick={onExit} aria-label="Back to home">
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <Logo />

        <span className="photo-count" aria-label={`${photoCount} of 4 photos added`}>{photoCount}/4</span>

        <button type="button" className="download-button" onClick={handleDownload} disabled={exporting}>
          {exporting ? <LoaderCircle className="spin" size={17} /> : <Download size={17} aria-hidden="true" />}
          <span>Download</span>
        </button>
      </header>

      <main className="editor-container" data-tab={tab}>
        <div className="editor-heading">
          <span className="section-kicker">YOUR PERSONAL PHOTOBOOTH</span>
          <h1>
            Create your
            <span> memory.</span>
          </h1>
          <p>Add your photos, choose your mood, and make something worth keeping.</p>
        </div>

        <div className="mobile-tabs" role="tablist" aria-label="Editor view">
          <button type="button" role="tab" aria-selected={tab === 'edit'} className={tab === 'edit' ? 'active' : ''} onClick={() => switchTab('edit')}>
            Edit
          </button>
          <button type="button" role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'active' : ''} onClick={() => switchTab('preview')}>
            Preview
          </button>
        </div>

        <div className="editor-layout" data-tab={tab} aria-busy={!ready}>
          <div className="editor-panel">
            <div className="panel-heading">
              <span>01</span>
              <h2>Your Photos</h2>
            </div>
            <p className="panel-description">Upload up to four photos — JPEG, PNG or WebP.</p>
            <PhotoSlots
              photos={state.photos}
              busy={busy}
              onFiles={actions.addFiles}
              onRemove={actions.removePhoto}
              onSwap={actions.swapPhotos}
              onAdjust={setAdjusting}
              onCamera={openCamera}
            />

            <div className="panel-divider"></div>

            <div className="panel-heading">
              <span>02</span>
              <h2>Choose Your Mood</h2>
            </div>
            <TemplatePicker value={state.templateId} onChange={actions.setTemplate} />

            <div className="panel-divider"></div>

            <div className="panel-heading">
              <span>03</span>
              <h2>Personalize</h2>
            </div>
            <PersonalizePanel
              caption={state.caption}
              dateText={state.dateText}
              fit={state.fit}
              onCaption={actions.setCaption}
              onDate={actions.setDate}
              onToday={actions.today}
              onFit={actions.setFit}
            />

            <button type="button" className="reset-button" onClick={actions.reset}>
              <RotateCcw size={15} aria-hidden="true" />
              Reset Editor
            </button>
          </div>

          <PreviewPanel
            state={state}
            exporting={exporting}
            saving={saving}
            draftSavedAt={draftSavedAt}
            activeMemoryId={activeMemoryId}
            onDownload={handleDownload}
            onSave={handleSave}
          />
        </div>
      </main>
      <div className="action-bar">
        {tab === 'edit' ? (
          <button type="button" className="ghost-button" onClick={() => switchTab('preview')}>
            See preview
          </button>
        ) : (
          <button type="button" className="ghost-button" onClick={handleSave} disabled={saving}>
            {saving ? <LoaderCircle className="spin" size={16} /> : <Save size={16} aria-hidden="true" />}
            {activeMemoryId ? 'Update' : 'Save'}
          </button>
        )}
        <button type="button" className="preview-download" onClick={handleDownload} disabled={exporting}>
          {exporting ? <LoaderCircle className="spin" size={16} /> : <Download size={16} aria-hidden="true" />}
          {exporting ? 'Preparing…' : 'Download PNG'}
        </button>
      </div>

      {cameraOpen && (
        <CameraCapture
          freeSlots={freeSlots}
          onCapture={handleCapture}
          onClose={() => setCameraOpen(false)}
          onFull={() => {
            setCameraOpen(false);
            notify('All frames are filled. Adjust, pick a mood and download!', 'success');
          }}
        />
      )}

      {adjusting !== null && state.photos[adjusting] && (
        <PhotoAdjuster
          key={state.photos[adjusting].id}
          index={adjusting}
          photo={state.photos[adjusting]}
          view={state.views[adjusting]}
          fit={state.fit}
          templateId={state.templateId}
          onChange={actions.setView}
          onClose={() => setAdjusting(null)}
        />
      )}
    </div>
  );
}
