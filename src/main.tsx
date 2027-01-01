import React from 'react'
import ReactDOM from 'react-dom/client'
import Gate from "./app/Gate"
import './styles/index.css'

if (new URLSearchParams(location.search).has('scan')) sessionStorage.setItem('cine-scan', '1')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Gate />
  </React.StrictMode>,
)
