import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { restore } from './services/auth';
import { useHotelStore } from './store/useHotelStore';

if (import.meta.env.VITE_DEMO_MODE === 'true') {
  useHotelStore.getState().enterDemoAdmin();
} else {
  const user = restore();
  if (user) useHotelStore.setState({ admin: { name: user.name, role: user.role } });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
);
