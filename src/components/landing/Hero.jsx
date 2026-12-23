import { ArrowUpRight, Heart, Sparkles } from 'lucide-react';
import StripCanvas from '../common/StripCanvas.jsx';

export default function Hero({ templateId, onStart }) {
  return (
    <header className="hero" id="top">
      <div className="hero-left">
        <div className="eyebrow">
          <span className="eyebrow-dot"></span>
          YOUR LITTLE DIGITAL PHOTOBOOTH
        </div>

        <h1>
          Little moments,
          <br />
          <span>big memories.</span>
        </h1>

        <p className="hero-description">
          Turn your favorite moments into something worth keeping. Create your own photostrip, add a little
          personality, and take memories with you.
        </p>

        <div className="hero-actions">
          <button type="button" className="primary-button" onClick={() => onStart()}>
            Create Your Strip
            <ArrowUpRight size={18} aria-hidden="true" />
          </button>
          <a href="#about" className="secondary-button">Explore Snapstrip</a>
        </div>

        <ul className="hero-chips" aria-label="Highlights">
          <li>100% private</li>
          <li>3 hand-made templates</li>
          <li>HD PNG export</li>
        </ul>
      </div>

      <div className="hero-right">
        <div className="floating-note note-top">
          <span>MEMORIES</span>
          <Heart size={15} fill="#d95743" color="#d95743" aria-hidden="true" />
        </div>

        <div className="hero-strip">
          <StripCanvas sample templateId={templateId} scale={0.45} label={`Example photostrip in the ${templateId} template`} />
        </div>

        <div className="floating-note note-bottom">
          <Sparkles size={15} aria-hidden="true" />
          <span>Keep this moment.</span>
        </div>

        <div className="decor-star star-one" aria-hidden="true">✳</div>
        <div className="decor-star star-two" aria-hidden="true">✦</div>
      </div>
    </header>
  );
}
