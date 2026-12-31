import React from 'react';
import { createRoot } from 'react-dom/client';
import { createStageGame } from './game/StageGame';
import { App } from './ui/App';
import './ui/styles.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root was not found.');
}

createRoot(rootElement).render(
  <React.StrictMode>
    <App gameFactory={createStageGame} />
  </React.StrictMode>,
);
