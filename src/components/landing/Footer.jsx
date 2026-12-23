import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo.jsx';
import { clearAll } from '../../lib/storage/db.js';
import { useToast } from '../../hooks/useToast.jsx';

export default function Footer({ onWiped }) {
  const [confirming, setConfirming] = useState(false);
  const { notify } = useToast();

  async function wipe() {
    try {
      await clearAll();
      onWiped?.();
      notify('All saved photos and memories were removed from this device.', 'success');
    } catch {
      notify('Nothing to clear, or storage is unavailable.', 'info');
    }
    setConfirming(false);
  }

  return (
    <footer className="footer">
      <Logo />
      <p>Made with love &amp; a little nostalgia.</p>

      <div className="privacy-box">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>Everything stays on your device.</span>
        {confirming ? (
          <>
            <button type="button" className="link-button danger" onClick={wipe}>Yes, delete everything</button>
            <button type="button" className="link-button" onClick={() => setConfirming(false)}>Cancel</button>
          </>
        ) : (
          <button type="button" className="link-button" onClick={() => setConfirming(true)}>Clear my data</button>
        )}
      </div>

      <span className="footer-copy">© 2026 SNAPSTRIP STUDIO</span>
    </footer>
  );
}
