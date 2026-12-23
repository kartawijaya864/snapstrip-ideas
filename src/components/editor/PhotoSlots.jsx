import { useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, Crop, ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { cameraSupport } from '../../lib/camera.js';

const ACCEPT = 'image/jpeg,image/png,image/webp';

function PhotoSlot({ index, photo, busy, count, onFiles, onRemove, onSwap, onAdjust }) {
  const [over, setOver] = useState(false);

  const onDrop = (event) => {
    event.preventDefault();
    setOver(false);
    if (event.dataTransfer?.files?.length) onFiles(event.dataTransfer.files, index);
  };

  return (
    <div
      className={`upload-box${over ? ' is-over' : ''}${photo ? ' has-photo' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      {photo ? (
        <div className="uploaded-photo">
          <img src={photo.url} alt={`Photo ${index + 1}`} />
          <span className="slot-number">0{index + 1}</span>

          <div className="slot-tools">
            <button type="button" onClick={() => onSwap(index, index - 1)} disabled={index === 0} aria-label={`Move photo ${index + 1} earlier`}>
              <ArrowLeft size={14} />
            </button>
            <button type="button" onClick={() => onSwap(index, index + 1)} disabled={index === count - 1} aria-label={`Move photo ${index + 1} later`}>
              <ArrowRight size={14} />
            </button>
            <button type="button" className="danger" onClick={() => onRemove(index)} aria-label={`Remove photo ${index + 1}`}>
              <Trash2 size={14} />
            </button>
          </div>

          <div className="slot-bar">
            <label className="replace-photo">
              <Upload size={13} aria-hidden="true" /> Replace
              <input
                type="file"
                accept={ACCEPT}
                onChange={(e) => {
                  onFiles(e.target.files, index);
                  e.target.value = '';
                }}
              />
            </label>
            <button type="button" className="adjust-photo" onClick={() => onAdjust(index)}>
              <Crop size={13} aria-hidden="true" /> Adjust
            </button>
          </div>
        </div>
      ) : (
        <label className="upload-label">
          <Upload size={22} aria-hidden="true" />
          <span>Photo {index + 1}</span>
          <small>Tap or drop to upload</small>
          <input
            type="file"
            accept={ACCEPT}
            onChange={(e) => {
              onFiles(e.target.files, index);
              e.target.value = '';
            }}
          />
        </label>
      )}

      {busy && (
        <div className="slot-busy" aria-live="polite">
          <LoaderCircle className="spin" size={22} aria-label="Processing photo" />
        </div>
      )}
    </div>
  );
}

export default function PhotoSlots({ photos, busy, onFiles, onRemove, onSwap, onAdjust, onCamera }) {
  const canStream = cameraSupport().supported;
  return (
    <>
      <div className="upload-grid">
        {photos.map((photo, index) => (
          <PhotoSlot
            key={index}
            index={index}
            photo={photo}
            busy={busy[index]}
            count={photos.length}
            onFiles={onFiles}
            onRemove={onRemove}
            onSwap={onSwap}
            onAdjust={onAdjust}
          />
        ))}
      </div>

      <div className="photo-actions">
        {canStream ? (
          <button type="button" className="camera-button" onClick={onCamera}>
            <Camera size={18} aria-hidden="true" />
            Take photos
          </button>
        ) : (
          // tanpa getUserMedia (mis. http di HP): buka aplikasi kamera bawaan lewat atribut capture
          <label className="camera-button">
            <Camera size={18} aria-hidden="true" />
            Take a photo
            <input
              type="file"
              accept={ACCEPT}
              capture="user"
              onChange={(e) => {
                onFiles(e.target.files, null);
                e.target.value = '';
              }}
            />
          </label>
        )}

        <label className="bulk-add">
          <ImagePlus size={16} aria-hidden="true" />
          Upload photos
          <input
            type="file"
            accept={ACCEPT}
            multiple
            onChange={(e) => {
              onFiles(e.target.files, null);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      <p className="privacy-note">
        Photos and camera frames stay on your device. They are resized and stripped of location data (EXIF) when added.
      </p>
    </>
  );
}
