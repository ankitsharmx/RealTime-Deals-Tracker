import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-lg h-full flex flex-col border border-gray-200">
      {/* Image area same height as real card */}
      <div className="w-full h-56 bg-gray-200 rounded-t-xl animate-pulse" />

      {/* Card body */}
      <div className="p-4 flex-1 flex flex-col">
        {/* Title */}
        <div className="h-5 bg-gray-300 rounded w-full mb-2 animate-pulse" />
        <div className="h-5 bg-gray-200 rounded w-2/3 mb-4 animate-pulse" />

        {/* Spacer to push footer to bottom */}
        <div className="flex-1" />

        {/* Footer: price + button placeholders aligned like the real card */}
        <div className="flex items-center justify-between mt-4">
          <div className="h-7 bg-gray-300 rounded w-24 animate-pulse" />
          <div className="h-9 bg-gray-300 rounded-full w-28 animate-pulse" />
        </div>
      </div>
    </div>
  );
}