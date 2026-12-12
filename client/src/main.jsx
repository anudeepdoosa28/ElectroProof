
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Verify from './Verify.jsx'

const isVerificationPage = window.location.pathname.startsWith('/verify/')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isVerificationPage ? <Verify /> : <App />}
  </StrictMode>,
)
