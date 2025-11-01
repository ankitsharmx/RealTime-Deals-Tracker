import React from 'react';

export default function AdminDealRow({ deal, onDelete, onToggleHide, onEdit }){
  return (
    <tr className="border-t border-gray-200 hover:bg-gray-50 transition-colors">
      <td className="p-3 align-top">
        <div className="flex items-start gap-3">
          <img src={deal.image || '/placeholder.png'} alt={deal.title} className="w-16 h-16 object-cover rounded shadow-md" />
          <div>
            <div className="font-semibold text-gray-800 line-clamp-2">{deal.title}</div>
            <div className="text-xs text-gray-500 break-all hover:text-orange-600 transition-colors">{deal.url}</div>
          </div>
        </div>
      </td>
      <td className="p-3 align-top text-gray-600">{deal.store || '—'}</td>
      <td className="p-3 align-top font-bold text-green-700">₹{deal.price ?? '—'}</td>
      <td className="p-3 align-top text-gray-500 line-through">₹{deal.oldPrice ?? '—'}</td>
      <td className="p-3 align-top">
        <div className="flex gap-1 flex-wrap">
          {(deal.tags || []).slice(0,5).map(t => (
            <span key={t} className="px-2 py-0.5 text-xs bg-orange-100 text-orange-800 rounded-full font-medium">{t}</span>
          ))}
        </div>
      </td>
      <td className="p-3 align-top">
        <div className="flex gap-2">
          <button onClick={onEdit} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm transition-colors shadow-sm">Edit</button>
          <button onClick={()=>onToggleHide(!deal.hidden)} className={`px-3 py-1 text-sm rounded transition-colors shadow-sm ${deal.hidden ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-500' : 'bg-gray-300 text-gray-900 hover:bg-gray-400'}`}>
            {deal.hidden ? 'Unhide' : 'Hide'}
          </button>
          <button onClick={onDelete} className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm transition-colors shadow-sm">Delete</button>
        </div>
      </td>
    </tr>
  );
}