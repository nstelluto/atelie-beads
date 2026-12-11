import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { prepararInstalacao } from './instalar'
import App from './App'
import './estilos.css'

prepararInstalacao()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
