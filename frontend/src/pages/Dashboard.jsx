import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import AdminDealRow from '../components/AdminDealRow';
import EditDealModal from '../components/EditDealModal';
import BulkUploadModal from '../components/BulkUploadModal';

export default function Dashboard(){
  const [deals, setDeals] = useState([]);
  const [stats, setStats] = useState({ total:0, hidden:0, recent:0 });
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [showBulk, setShowBulk] = useState(false);

  useEffect(()=> { fetchDeals() }, [page]);

  async function fetchDeals(search){
    setLoading(true);
    try {
      const params = { limit, page };
      if(search || q) params.q = search ?? q;
      const res = await api.get('/admin/deals', { params }).catch(async err => {
        // fallback to public endpoint if admin listing not available
        return await api.get('/deals', { params });
      });
      // If backend returns paginated object: { docs:[], total, hiddenCount } adapt here
      const data = Array.isArray(res.data) ? res.data : (res.data.docs || res.data.items || []);
      setDeals(data);
      // compute simple stats
      setStats({
        total: res.data.total || data.length,
        hidden: res.data.hiddenCount || data.filter(d => d.hidden).length,
        recent: data.filter(d => {
          const created = new Date(d.createdAt || d.createdAt).getTime();
          return Date.now() - created < 1000*60*60*24; // 24h
        }).length
      });
    } catch (err){
      console.error('fetchDeals', err);
    } finally { setLoading(false); }
  }

  function onSearch(e){
    e.preventDefault();
    setPage(1);
    fetchDeals(q);
  }

  async function onDelete(id){
    if(!confirm('Delete this deal permanently?')) return;
    try {
      await api.delete(`/admin/deals/${id}`);
      setDeals(prev => prev.filter(d => d._id !== id));
    } catch (err) { console.error(err); alert('Delete failed'); }
  }

  async function onToggleHide(id, hide){
    try {
      const res = await api.put(`/admin/deals/${id}`, { hidden: hide });
      setDeals(prev => prev.map(d => d._id === id ? res.data : d));
    } catch (err) { console.error(err); alert('Update failed'); }
  }

  function openEdit(deal){ setSelectedDeal(deal); }
  function closeEdit(){ setSelectedDeal(null); }

  async function onUpdate(updated){
    setDeals(prev => prev.map(d => d._id === updated._id ? updated : d));
    closeEdit();
  }

  async function onBulkUploaded(items){
    // items is an array of deal objects already posted in BulkUploadModal
    // refresh listing after bulk upload
    fetchDeals();
    setShowBulk(false);
  }

  return (
    <div className="min-h-screen p-6 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
            <p className="text-sm text-gray-600">Manage deals, bulk uploads, and site data.</p>
          </div>

          <div className="flex gap-3">
            <button onClick={()=>setShowBulk(true)} className="px-4 py-2 bg-emerald-500 text-white rounded shadow">Bulk Upload</button>
            <a href="/" className="px-4 py-2 bg-white border rounded text-gray-700">View Site</a>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded shadow">
            <div className="text-sm text-gray-500">Total Deals</div>
            <div className="text-2xl font-bold">{stats.total}</div>
          </div>
          <div className="bg-white p-4 rounded shadow">
            <div className="text-sm text-gray-500">Hidden / Paused</div>
            <div className="text-2xl font-bold">{stats.hidden}</div>
          </div>
          <div className="bg-white p-4 rounded shadow">
            <div className="text-sm text-gray-500">Posted in last 24h</div>
            <div className="text-2xl font-bold">{stats.recent}</div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="bg-white p-4 rounded shadow mb-4">
          <form onSubmit={onSearch} className="flex gap-2 items-center">
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by title / url" className="flex-1 p-2 border rounded" />
            <button className="px-4 py-2 bg-indigo-600 text-white rounded">Search</button>
            <button type="button" onClick={()=>{ setQ(''); fetchDeals('') }} className="px-4 py-2 bg-gray-100 rounded">Reset</button>
          </form>
        </div>

        {/* Deals list */}
        <div className="bg-white p-2 rounded shadow">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-left text-xs font-medium text-gray-500">Deal</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500">Store</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500">Price</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500">Old Price</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500">Tags</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="6" className="p-6 text-center">Loading…</td></tr>
                ) : deals.length === 0 ? (
                  <tr><td colSpan="6" className="p-6 text-center">No deals found</td></tr>
                ) : deals.map(d => (
                  <AdminDealRow
                    key={d._id}
                    deal={d}
                    onDelete={()=>onDelete(d._id)}
                    onToggleHide={(hide)=>onToggleHide(d._id, hide)}
                    onEdit={()=>openEdit(d)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination basic */}
          <div className="flex items-center justify-between py-3 px-2">
            <div className="text-sm text-gray-600">Page {page}</div>
            <div className="flex gap-2">
              <button onClick={()=>setPage(p => Math.max(1, p-1))} className="px-3 py-1 bg-gray-100 rounded">Prev</button>
              <button onClick={()=>setPage(p => p+1)} className="px-3 py-1 bg-gray-100 rounded">Next</button>
            </div>
          </div>
        </div>
      </div>

      {selectedDeal && <EditDealModal deal={selectedDeal} onClose={closeEdit} onUpdated={onUpdate} />}
      {showBulk && <BulkUploadModal onClose={()=>setShowBulk(false)} onDone={onBulkUploaded} />}
    </div>
  );
}
