import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@maya/assistant-ui/global.css';
import '@maya/assistant-ui/styles.css';
import './styles/app.css';
import { App } from './App';
import { RootErrorBoundary } from './components/RootErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </StrictMode>,
);
