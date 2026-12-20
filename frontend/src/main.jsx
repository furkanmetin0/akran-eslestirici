import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AyarlarSaglayici } from './Ayarlar'
import './stiller.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AyarlarSaglayici>
        <App />
      </AyarlarSaglayici>
    </BrowserRouter>
  </React.StrictMode>,
)
