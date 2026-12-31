import './styles/main.css';
import { mountApp } from './app/AppShell.js';
import { hydrateIcons } from './ui/icons.js';

function boot() {
  hydrateIcons(document);
  mountApp();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
