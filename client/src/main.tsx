import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { connection } from './state/sessionStore'
import { listenForFirstGesture } from './sound/player'

// Ao carregar a página (atualização, aba reaberta), volta para a sala se houver um token
// guardado. Fora do React: precisa acontecer uma única vez.
listenForFirstGesture()
void connection.reconnect()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
