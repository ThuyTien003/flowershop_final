import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css';
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthProvider'
import { Toaster } from 'react-hot-toast';

import { GoogleOAuthProvider } from "@react-oauth/google";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>

      <GoogleOAuthProvider clientId="662103447281-vv3cgacp3bsum77qocci0rsj4sdobm2t.apps.googleusercontent.com">

        <AuthProvider>
          <App />
          <Toaster position="top-right" reverseOrder={false} />
        </AuthProvider>

      </GoogleOAuthProvider>
    </BrowserRouter>
  </StrictMode>,
)


