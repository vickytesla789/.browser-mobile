import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/mobile.css';

class MobileErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            padding: 24,
            background: '#0b0f17',
            color: '#f5f7fc',
            minHeight: '100vh',
            fontFamily: 'sans-serif'
          }}
        >
          <h2 style={{ marginTop: 0 }}>.BROWSER Mobile Recovery</h2>
          <p style={{ color: '#98a4ba', fontSize: 13 }}>{this.state.error.message}</p>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.clear();
              } catch {
                // Ignore
              }
              window.location.reload();
            }}
            style={{
              padding: '10px 16px',
              borderRadius: 12,
              border: 'none',
              background: '#0a84ff',
              color: '#fff',
              fontWeight: 700
            }}
          >
            Reset &amp; Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MobileErrorBoundary>
      <App />
    </MobileErrorBoundary>
  </React.StrictMode>
);
