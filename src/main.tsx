import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { db } from './db/schema'

// 別タブや更新されたPWAが新しいDB版に上げようとしたら、古いコードのまま動かさず再読み込みする
db.on('versionchange', () => {
  window.location.reload()
  return false
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
