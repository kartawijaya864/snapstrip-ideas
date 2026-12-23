import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { purgeStaleDraft } from './lib/storage/db.js';
import './styles/base.css';
import './styles/landing.css';
import './styles/editor.css';

// Foto yang sedang diedit tidak boleh bocor ke pengunjung berikutnya
purgeStaleDraft();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
