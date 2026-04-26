// frontend/src/main.jsx
// React application entry point. Mounts <App /> into the #root div.
// Layer: frontend / bootstrapping.

import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
