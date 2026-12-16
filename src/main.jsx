import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
// Bundled fonts — loaded here (the single entry for the main window, Quick
// Capture and sticky notes) so every window renders them, even offline.
// Inter and Newsreader use their optical-size builds (opsz + wght axes).
import '@fontsource-variable/inter/opsz.css'
import '@fontsource-variable/inter/opsz-italic.css'
import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/newsreader/opsz-italic.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import '@fontsource-variable/jetbrains-mono/wght-italic.css'
import './index.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Uncaught render error:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: '100vh', gap: '12px',
          fontFamily: "'Inter Variable', Inter, 'Segoe UI', system-ui, sans-serif", color: '#1c1a17',
          background: '#f6f5f2', padding: '24px', textAlign: 'center',
        }}>
          <p style={{ fontSize: '15px', fontWeight: 600 }}>Something went wrong</p>
          <p style={{ fontSize: '13px', color: '#6b6760', maxWidth: 360 }}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <button
            onClick={() => this.setState({ error: null })}
            style={{
              marginTop: 8, padding: '8px 20px', borderRadius: 8, border: 'none',
              background: '#1c1a17', color: '#fff', fontSize: '13px', fontFamily: 'inherit', fontWeight: 500, cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
