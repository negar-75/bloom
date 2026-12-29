import React from 'react';import{createRoot}from'react-dom/client';import App from'./App';import'./styles.css';createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);

// Register Bloom's offline app shell. User data remains in the existing local/Supabase store.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('Bloom could not register its offline app shell:', error);
    });
  });
}
