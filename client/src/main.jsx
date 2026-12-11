import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import StudioApp from './components/studio/StudioApp.jsx';
import './index.css';

// Two pages: the Spaceborn site at "/", and the ANSA Studio app at "/ansa-studio/...".
const isStudio = window.location.pathname.startsWith('/ansa-studio');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isStudio ? <StudioApp /> : <App />}
  </React.StrictMode>
);
