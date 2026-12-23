import { useState } from 'react';
import Navbar from './Navbar.jsx';
import Hero from './Hero.jsx';
import Intro from './Intro.jsx';
import TemplateSection from './TemplateSection.jsx';
import MemoriesSection from './MemoriesSection.jsx';
import Footer from './Footer.jsx';
import { templateIds } from '../../data/templates.js';

export default function LandingPage({ onStart, onOpenMemory }) {
  const [selected, setSelected] = useState(templateIds[0]);
  const [galleryKey, setGalleryKey] = useState(0); // paksa muat ulang galeri setelah data dihapus

  return (
    <div className="app">
      <Navbar onStart={() => onStart(selected)} />
      <Hero templateId={selected} onStart={() => onStart(selected)} />
      <Intro />
      <TemplateSection selected={selected} onSelect={setSelected} onUse={onStart} />
      <MemoriesSection key={galleryKey} onOpen={onOpenMemory} onStart={() => onStart(selected)} />
      <Footer onWiped={() => setGalleryKey((k) => k + 1)} />
    </div>
  );
}
