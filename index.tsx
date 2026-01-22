
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

try {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (error) {
  console.error("Failed to mount React app:", error);
  rootElement.innerHTML = `<div style="padding: 20px; color: #ef4444; font-family: sans-serif;">
    <h1>Application Error</h1>
    <p>Failed to load the application. Check console for details.</p>
    <pre style="background: #1e293b; padding: 10px; border-radius: 8px; overflow: auto;">${error instanceof Error ? error.message : String(error)}</pre>
  </div>`;
}
