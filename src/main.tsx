import './zod-setup.ts';
import '@fontsource-variable/atkinson-hyperlegible-next';
import '@fontsource-variable/familjen-grotesk';
import './styles/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element in index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
