import React from 'react'
import ImageWithFallback from './ImageWithFallback'

const storeLogos = {
  'Amazon': 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg',
  'Amazon.in': 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg',
  'Flipkart': 'https://upload.wikimedia.org/wikipedia/commons/1/10/Flipkart_logo.png',
  'Myntra': 'https://upload.wikimedia.org/wikipedia/commons/3/36/Myntra_logo.png',
  'Other': 'https://via.placeholder.com/60x20?text=STORE'
}

function getLogo(store){
  if(!store) return storeLogos['Other']
  const s = store.toLowerCase()
  if(s.includes('flipkart')) return storeLogos['Flipkart']
  if(s.includes('amazon')) return storeLogos['Amazon']
  if(s.includes('myntra')) return storeLogos['Myntra']
  return storeLogos['Other']
}

export default function DealCard({ deal }){
  const price = Number(deal.price) || 0
  const oldPrice = deal.oldPrice ? Number(deal.oldPrice) : null
  let discount = null
  if (oldPrice && oldPrice > 0) {
    discount = Math.round((1 - price / oldPrice) * 100)
    if (discount < 0) discount = 0
    if (discount > 100) discount = 100
  }

  return (
    <div className="relative bg-white border border-gray-200 rounded-xl overflow-hidden shadow-lg h-full flex flex-col hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300">
      {/* Discount badge */}
      {discount >= 1 && (
        <div className="absolute left-3 top-3 bg-red-600 text-white text-sm font-extrabold px-3 py-1 rounded-full shadow-lg z-10 animate-pulse-once">
          {discount}% OFF
        </div>
      )}

      {/* Image */}
      <div className="w-full h-56 bg-gray-100 rounded-t-xl overflow-hidden">
        <ImageWithFallback src={deal.image} alt={deal.title} className="w-full h-full" />
      </div>

      {/* Body - make this flex so footer anchors to bottom */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-bold text-base text-gray-900 line-clamp-2" style={{minHeight: '3rem'}}>{deal.title}</h3>

        <div className="mt-4 flex items-center justify-between flex-1">
          <div>
            <div className="text-xl font-extrabold text-orange-600">₹{price}</div>
            {oldPrice ? <div className="text-sm text-gray-500 line-through">₹{oldPrice}</div> : null}
          </div>

          <div className="flex flex-col items-end gap-2 self-end">
            <img
              src={getLogo(deal.store)}
              alt={deal.store || 'Store'}
              className="w-20 h-8 object-contain"
              onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = storeLogos['Other']; }}
            />
            <a
              href={deal.url || '#'}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-1.5 bg-orange-500 text-white font-semibold rounded-full text-sm shadow-md hover:bg-orange-600 transition-colors transform hover:scale-105"
              aria-label={`Open deal ${deal.title}`}
            >
              Shop Now
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}