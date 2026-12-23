import { ArrowUpRight } from 'lucide-react';
import Logo from '../common/Logo.jsx';

export default function Navbar({ onStart }) {
  return (
    <nav className="navbar" aria-label="Main">
      <Logo as="a" href="#top" aria-label="Snapstrip home" />

      <div className="nav-links">
        <a href="#about">About</a>
        <a href="#templates">Templates</a>
        <a href="#gallery">Memories</a>
      </div>

      <button type="button" className="nav-button" onClick={() => onStart()}>
        Start Creating
        <ArrowUpRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
