// Jira issue panel (part B). Outside Jira (opened via a local server) it falls back to
// demo/mock/why-report.json so the UI can be built without Forge; see data.js.
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { enableTheme, loadReport } from './data.js';
import './styles.css';

enableTheme();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App load={loadReport} />
  </React.StrictMode>,
);
