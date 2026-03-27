/**
 * Bootstrap React : StrictMode, Router (chemins dans App.tsx), styles globaux.
 * L’état d’authentification vit dans AuthProvider (voir App.tsx), pas ici.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
