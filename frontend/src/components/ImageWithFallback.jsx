import React, { useState } from 'react';

const FALLBACK_SRC = '/placeholder.png'; // put a file at public/placeholder.png

export default function ImageWithFallback({ src, alt = '', className = '' }) {
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState(false);

  const finalSrc = err || !src ? FALLBACK_SRC : src;

  return (
    <div className={`relative overflow-hidden bg-gray-100 ${className}`}>
      {/* Skeleton/placeholder behind the image */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-3/4 h-3/4 bg-gray-200 animate-pulse rounded-lg" />
        </div>
      )}

      <img
        src={finalSrc}
        alt={alt}
        className={`w-full h-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        onLoad={() => setLoaded(true)}
        onError={(e) => { e.target.onerror = null; setErr(true); setLoaded(true); }}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}