import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { initPwa } from './utils/pwa';

// Terapkan tema tersimpan sebelum render pertama agar tidak terjadi kilatan tema terang.
try {
  const cachedTheme = localStorage.getItem('ibadahku-theme');
  if (cachedTheme === 'dark' || cachedTheme === 'light') {
    document.documentElement.dataset.theme = cachedTheme;
  }
} catch {
  // localStorage bisa diblokir pada mode privat; abaikan.
}

initPwa();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
