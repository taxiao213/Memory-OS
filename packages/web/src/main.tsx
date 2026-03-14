import React from 'react'
import ReactDOM from 'react-dom/client'

function App() {
  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white'
    }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '64px', marginBottom: '20px' }}>🧠 MemoryOS</h1>
        <p style={{ fontSize: '24px', opacity: 0.9 }}>记忆管理系统</p>
        <p style={{ fontSize: '16px', opacity: 0.7, marginTop: '40px' }}>Web 界面开发中...</p>
      </div>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
