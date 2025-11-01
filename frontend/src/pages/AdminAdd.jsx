// frontend/src/pages/AdminAdd.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api'; // axios instance that injects Authorization header

export default function AdminAdd(){
  const [form, setForm] = useState({
    title: '',
    store: '',
    price: '',
    oldPrice: '',
    url: '',
    image: '',
    tags: ''
  });
  const [msg, setMsg] = useState('');
  const nav = useNavigate();

  async function submit(e){
    e.preventDefault();
    setMsg('');
    try {
      const body = {
        ...form,
        price: Number(form.price) || 0,
        oldPrice: form.oldPrice ? Number(form.oldPrice) : undefined,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : []
      };

      const res = await api.post('/admin/deals', body); // uses token from api interceptor
      setMsg('Deal added: ' + (res.data._id || 'OK'));
      setForm({ title:'', store:'', price:'', oldPrice:'', url:'', image:'', tags:'' });

      // navigate back to main with refresh flag so homepage re-fetches
      nav('/?r=1', { replace: true });
    } catch (err) {
      console.error('Add deal error:', err);
      setMsg(err.response?.data?.error || 'Error adding deal');
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-xl mx-auto bg-white p-4 rounded shadow">
        <h2 className="text-xl font-semibold mb-4">Admin — Add Deal</h2>
        {msg && <div className="mb-2 text-sm text-green-600">{msg}</div>}
        <form onSubmit={submit} className="space-y-2">
          <input className="w-full p-2 border rounded" placeholder="Title" value={form.title} onChange={e=>setForm({...form, title: e.target.value})} required />
          <input className="w-full p-2 border rounded" placeholder="Store" value={form.store} onChange={e=>setForm({...form, store: e.target.value})} />
          <div className="flex gap-2">
            <input className="flex-1 p-2 border rounded" placeholder="Price" value={form.price} onChange={e=>setForm({...form, price: e.target.value})} />
            <input className="flex-1 p-2 border rounded" placeholder="Old Price" value={form.oldPrice} onChange={e=>setForm({...form, oldPrice: e.target.value})} />
          </div>
          <input className="w-full p-2 border rounded" placeholder="URL" value={form.url} onChange={e=>setForm({...form, url: e.target.value})} />
          <input className="w-full p-2 border rounded" placeholder="Image URL" value={form.image} onChange={e=>setForm({...form, image: e.target.value})} />
          <input className="w-full p-2 border rounded" placeholder="Tags (comma separated)" value={form.tags} onChange={e=>setForm({...form, tags: e.target.value})} />
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-500">Logged as admin</div>
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded">Add Deal</button>
          </div>
        </form>
      </div>
    </div>
  );
}
