import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useLocation } from 'react-router-dom'
import DealCard from './components/DealCard'
import SkeletonCard from './components/SkeletonCard'

const API = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api'

function getToken() {
  try { return localStorage.getItem('admin_token') } catch { return null }
}

export default function App(){
  const [deals, setDeals] = useState([])
  const [q, setQ] = useState('')
  const [storeFilter, setStoreFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [stores, setStores] = useState([])
  const [isAdmin, setIsAdmin] = useState(Boolean(getToken()))
  const [loading, setLoading] = useState(true)

  const location = useLocation()

  // Initial deal fetching (not changed)
  useEffect(()=>{ fetchDeals() }, []) 
  
  // ======================================================================
  // ⚡ SSE: RECEIVE REAL-TIME newDeal EVENTS (ROBUST, DEDUPING, RECONNECT)
  // ======================================================================
  useEffect(() => {
    // Build root URL (strip trailing /api if API includes it)
    const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';
    const root = apiBase.replace(/\/api\/?$/i, '');
    const url = root + '/events';

    let es = null;
    let reconnectTimer = null;

    function connect() {
      // Clear any pending reconnect timer first
      if (reconnectTimer) clearTimeout(reconnectTimer); 
      
      es = new EventSource(url);

      es.addEventListener('open', () => {
        console.log('SSE connected to', url);
      });

      es.addEventListener('error', (e) => {
        console.warn('SSE error', e);
        // close and try reconnect after a pause
        try { es.close(); } catch {}
        reconnectTimer = setTimeout(connect, 5000); // Attempt reconnection after 5 seconds
      });

      es.addEventListener('newDeal', (e) => {
        try {
          const newDeal = JSON.parse(e.data);
          if (!newDeal || !newDeal._id) return;

          // Prepend only if not already present (Dynamic Loading Logic)
          setDeals(prev => {
            if (!prev) return [newDeal];
            if (prev.some(d => d._id === newDeal._id)) return prev;
            return [newDeal, ...prev];
          });

          // Keep stores list up-to-date
          setStores(prevStores => {
            const s = newDeal.store || 'Other';
            if (!s) return prevStores;
            if (prevStores.includes(s)) return prevStores;
            return [s, ...prevStores];
          });

        } catch (err) {
          console.error('Invalid newDeal event', err);
        }
      });
    }

    connect(); // initial connect

    // cleanup on unmount
    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      try { es && es.close(); } catch {}
    };
  }, []);
  // ======================================================================


  // ... (rest of the App.jsx file remains the same) ...

  // listen for storage events so header updates when token set in another tab
  useEffect(() => {
    function onStorage(e){
      if(e.key === 'admin_token') setIsAdmin(Boolean(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // also update local state when navigating back from login/logout flow
  useEffect(() => { setIsAdmin(Boolean(getToken())) }, [location.pathname])

  // watch location.search for admin refresh flag
  useEffect(()=>{
    const params = new URLSearchParams(location.search)
    if(params.get('r') === '1'){
      fetchDeals()
      window.history.replaceState({}, '', '/')
    }
  }, [location.search])

  async function fetchDeals(search){
    setLoading(true)
    try{
      const res = await axios.get(`${API}/deals`, { params: { q: search } })
      setDeals(res.data || [])
      const unique = Array.from(new Set((res.data || []).map(d => d.store || 'Other'))).filter(Boolean).sort()
      setStores(unique)
    }catch(err){ 
      console.error(err) 
      setDeals([])
    } finally {
      setLoading(false)
    }
  }

  function onSearch(e){
    e.preventDefault()
    fetchDeals(q)
  }

  function logout() {
    localStorage.removeItem('admin_token')
    setIsAdmin(false)
    window.location.href = '/login'
  }

  const visible = deals
    .filter(d => storeFilter === 'all' ? true : (d.store || 'Other') === storeFilter)
    .sort((a,b) => {
      if(sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt)
      if(sortBy === 'price-asc') return (a.price||0) - (b.price||0)
      if(sortBy === 'price-desc') return (b.price||0) - (a.price||0)
      if(sortBy === 'discount') {
        const da = a.oldPrice && a.price ? (1 - a.price / a.oldPrice) : 0
        const db = b.oldPrice && b.price ? (1 - b.price / b.oldPrice) : 0
        return db - da
      }
      return 0
    })

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <header className="max-w-7xl mx-auto">
        <div className="flex items-start justify-between pb-3">
          <div>
            <h1 className="text-4xl font-extrabold text-orange-600">RealTime Deals:</h1>
          </div>

          {/* top-right links */}
          <div className="flex items-center gap-3">
            
            <Link 
                to="/join-bot" 
                className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm transition-colors font-semibold shadow-sm hover:bg-green-600 whitespace-nowrap"
            >
                Get Alert on Big Discount
            </Link>

            {isAdmin ? (
              <>
                <button onClick={logout} className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm transition-colors font-semibold shadow-sm">Logout</button>
                <Link to="/admin/dashboard" className="text-sm text-blue-600 hover:text-blue-800 font-semibold">Admin Dashboard</Link>
              </>
            ) : (
              <Link to="/login" className="text-sm text-blue-600 hover:text-blue-800 font-semibold">Login</Link>
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-3 py-4">
          <form onSubmit={onSearch} className="flex gap-2 flex-1">
            <input 
              className="flex-1 p-3 border border-gray-300 rounded-lg shadow-inner focus:ring-2 focus:ring-orange-400 focus:border-orange-400" 
              value={q} 
              onChange={e=>setQ(e.target.value)} 
              placeholder="Search products or tags..." 
            />
            <button className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold shadow-md transition-colors">Search</button>
          </form>

          <div className="flex gap-3 items-center mt-2 md:mt-0">
            <select 
              value={storeFilter} 
              onChange={e=>setStoreFilter(e.target.value)} 
              className="px-4 py-3 rounded-lg border border-gray-300 shadow-inner bg-white text-gray-700 font-medium"
            >
              <option value="all">---All Stores---</option>
              {stores.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <select 
              value={sortBy} 
              onChange={e=>setSortBy(e.target.value)} 
              className="px-4 py-3 rounded-lg border border-gray-300 shadow-inner bg-white text-gray-700 font-medium"
            >
              <option value="newest">--------Sort By---------</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
              <option value="discount">Best Discount</option>
            </select>
          </div>
        </div>

        <hr className="mt-2 border-t-4 border-orange-500" />
      </header>

      <main className="max-w-7xl mx-auto mt-8">
        {loading ? (
          <section className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
          </section>
        ) : (
          <section className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {visible.map(d => <DealCard key={d._id} deal={d} />)}
          </section>
        )}
        
        {!loading && visible.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            <h2 className="text-2xl font-semibold mb-2">No Deals Found</h2>
            <p>Try adjusting your search or filters.</p>
          </div>
        )}
      </main>
    </div>
  )
}