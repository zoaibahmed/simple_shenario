import {StoreNotifications} from "./components/Feedback"
import { AuthProvider } from './context/AuthContext'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import './index.css'
import './styles/Cursors.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider><App /><StoreNotifications /></AuthProvider>
    </HashRouter>
  </StrictMode>,
)
