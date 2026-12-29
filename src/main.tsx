import { StrictMode, Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

class RootErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ fontFamily: 'system-ui', padding: 32, maxWidth: 560 }}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>Something broke on this page</h1>
          <p style={{ color: '#5C4F42', marginBottom: 16 }}>{this.state.error.message}</p>
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            style={{ padding: '10px 16px', borderRadius: 999, background: '#1C1612', color: '#F4EFE6', border: 0 }}
          >
            Back to home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    });
    caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
  } else {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </StrictMode>
);
