import React, { useState } from 'react';
import api from '../lib/api'; // NOTE: Ensure you have this API helper defined

export default function EditDealModal({ deal, onClose, onUpdated }){
  const [form, setForm] = useState({
    title: deal.title || '',
    store: deal.store || '',
    price: deal.price || '',
    oldPrice: deal.oldPrice || '',
    url: deal.url || '',
    image: deal.image || '',
    tags: (deal.tags || []).join(', ')
  });
  const [saving, setSaving] = useState(false);

  async function submit(e){
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        ...form,
        price: Number(form.price) || 0,
        oldPrice: form.oldPrice ? Number(form.oldPrice) : undefined,
        tags: form.tags ? form.tags.split(',').map(t=>t.trim()).filter(Boolean) : []
      };
      const res = await api.put(`/admin/deals/${deal._id}`, body);
      onUpdated(res.data);
    } catch (err) {
      console.error('update err', err);
      alert('Update failed');
    } finally { setSaving(false); }
  }

  const inputClass = "w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-xl p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="text-xl font-bold text-gray-800">Edit Deal</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 transition-colors text-lg font-semibold">✕</button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <input className={inputClass} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Deal Title" required />
          
          <div className="flex gap-3">
            <input className={`${inputClass} flex-1`} value={form.store} onChange={e=>setForm({...form,store:e.target.value})} placeholder="Store" required />
            <input className={`${inputClass} flex-1`} value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="Price (e.g. 1299)" type="number" step="0.01" />
            <input className={`${inputClass} flex-1`} value={form.oldPrice} onChange={e=>setForm({...form,oldPrice:e.target.value})} placeholder="Old Price (e.g. 2999)" type="number" step="0.01" />
          </div>
          
          <input className={inputClass} value={form.url} onChange={e=>setForm({...form,url:e.target.value})} placeholder="URL Link" type="url" required />
          <input className={inputClass} value={form.image} onChange={e=>setForm({...form,image:e.target.value})} placeholder="Image URL" type="url" />
          <input className={inputClass} value={form.tags} onChange={e=>setForm({...form,tags:e.target.value})} placeholder="Tags (comma separated, e.g., 'electronics, sale')" />
          
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-5 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-semibold shadow-md disabled:bg-gray-400">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}