import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Import self-hosted fonts via @fontsource packages
// This automatically bundles the .woff2 files and injects the correct @font-face rules.
import '@fontsource/vt323';
import '@fontsource/inter';

// Find the 'root' div in index.html
const rootElement = document.getElementById('root')

// Create a React root and render the App component
ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)