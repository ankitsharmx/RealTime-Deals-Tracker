// frontend/src/main.jsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import App from './App'
import AdminAdd from './pages/AdminAdd'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import JoinBotPage from './pages/JoinBotPage' // <-- NEW IMPORT
import RequireAuth from './components/RequireAuth'
import './index.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/join-bot" element={<JoinBotPage />} /> {/* <-- NEW ROUTE */}
        <Route path="/login" element={<Login />} />
        
        {/* Protected Admin Routes */}
        <Route path="/admin/dashboard" element={
          <RequireAuth><Dashboard /></RequireAuth>
        } />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/add" element={
          <RequireAuth><AdminAdd /></RequireAuth>
        } />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
)