import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { applyCached } from './lib/theme'
import { handlePush } from './lib/toast'
applyCached()
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => {
  const had = !!navigator.serviceWorker.controller
  navigator.serviceWorker.register('/sw.js').then(r => r.update()).catch(() => {})
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.type === 'push') handlePush(e.data.data) })
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload() })
})
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><App/></BrowserRouter></React.StrictMode>)
