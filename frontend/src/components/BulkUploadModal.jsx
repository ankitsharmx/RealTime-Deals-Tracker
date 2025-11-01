import React, { useState } from 'react';
import Papa from 'papaparse';
import api from '../lib/api'; // NOTE: Ensure you have this API helper defined

export default function BulkUploadModal({ onClose, onDone }){
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState({ total:0, done:0, errors:0 });

  function onFileChange(e){
    setFile(e.target.files[0]);
  }

  function parseAndUpload(){
    if(!file) return alert('Choose a CSV file');
    setProgress({ total:0, done:0, errors:0 });
    
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data;
        setProgress({ total: rows.length, done:0, errors:0 });
        for(const r of rows){
          // map CSV columns to deal object - adjust as needed
          const deal = {
            title: r.title || r['Product Name'] || r.name,
            store: r.store || r.storeName,
            price: Number(r.price || r.discountedPrice) || 0,
            oldPrice: Number(r.oldPrice || r.mrp) || undefined,
            url: r.url || r.link,
            image: r.image || r.img,
            tags: r.tags ? r.tags.split(',').map(t=>t.trim()).filter(Boolean) : []
          };
          try {
            await new Promise(r => setTimeout(r, 50)); 
            await api.post('/admin/deals', deal);
            setProgress(p=>({ ...p, done: p.done+1 }));
          } catch (err) {
            console.error('bulk upload error', err);
            setProgress(p=>({ ...p, errors: p.errors+1 }));
          }
        }
        onDone && onDone();
      }
    });
  }

  const isUploading = progress.total > 0 && progress.done + progress.errors < progress.total;
  const isComplete = progress.total > 0 && progress.done + progress.errors === progress.total;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-xl rounded-xl p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="text-xl font-bold text-gray-800">Bulk Upload Deals (CSV)</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 transition-colors text-lg font-semibold">✕</button>
        </div>

        <div className="space-y-4">
          <input type="file" accept=".csv" onChange={onFileChange} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100" />
          
          <div className="flex gap-3">
            <button 
              onClick={parseAndUpload} 
              disabled={isUploading || !file}
              className={`px-6 py-2 rounded-lg font-semibold transition-colors shadow ${isUploading || !file ? 'bg-gray-400 text-gray-700 cursor-not-allowed' : 'bg-orange-500 hover:bg-orange-600 text-white'}`}
            >
              {isUploading ? 'Processing...' : 'Start Upload'}
            </button>
            <button onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-semibold">Cancel</button>
          </div>

          {progress.total > 0 && (
            <div className="mt-4 p-3 border-l-4 border-orange-500 bg-orange-50 rounded">
              <div className="text-sm font-semibold text-gray-700 mb-1">Upload Progress:</div>
              <p className="text-sm text-gray-600">
                Processed: <span className="font-bold text-green-700">{progress.done}</span> / {progress.total}
                {progress.errors > 0 && <span className="ml-4 text-red-600 font-bold">Errors: {progress.errors}</span>}
              </p>
              {isComplete && <p className="mt-1 font-bold text-orange-700">Bulk upload complete!</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}