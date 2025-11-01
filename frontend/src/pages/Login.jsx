// src/pages/Login.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

export default function Login(){
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const nav = useNavigate();

  async function submit(e){
    e.preventDefault();
    setErr('');
    try {
      const res = await axios.post(`${API}/auth/login`, { username, password });
      const token = res.data.token;
      localStorage.setItem('admin_token', token);
      nav('/admin', { replace: true });
    } catch (e) {
      setErr(e.response?.data?.error || 'Login failed');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white p-6 rounded shadow">
        <h2 className="text-xl font-semibold mb-4">Admin Login</h2>
        {err && <div className="mb-2 text-red-600">{err}</div>}
        <form onSubmit={submit} className="space-y-3">
          <input className="w-full p-2 border rounded" placeholder="Username" value={username} onChange={e=>setUsername(e.target.value)} required />
          <input type="password" className="w-full p-2 border rounded" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} required />
          <div className="flex justify-between items-center">
            <button className="px-4 py-2 bg-indigo-600 text-white rounded">Login</button>
            <button type="button" onClick={()=>{ localStorage.removeItem('admin_token'); setUsername(''); setPassword(''); }} className="text-sm text-gray-500">Clear</button>
          </div>
        </form>
      </div>
    </div>
  );
}
