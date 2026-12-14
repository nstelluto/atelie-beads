import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './estilos.css'

// versões antigas instalavam um modo offline: remove, para não servir arquivos velhos
if ('serviceWorker' in navigator) void navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => void r.unregister())).catch(() => {})

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
