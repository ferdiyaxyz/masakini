'use client';

import React, { useState } from 'react';
import { Coffee, UtensilsCrossed } from 'lucide-react';
import { MenuCategory } from '../types/masakini';

interface MenuPhotoProps {
  src?: string;
  alt: string;
  kategori: MenuCategory;
  className?: string;
}

export const MenuPhoto: React.FC<MenuPhotoProps> = ({
  src,
  alt,
  kategori,
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    const Icon = kategori === 'Minuman' ? Coffee : UtensilsCrossed;
    return (
      <div
        className={`bg-gradient-to-br from-[#F3ECE1] via-[#FAF6F0] to-[#E6DDD0] flex flex-col items-center justify-center gap-1.5 text-[#5C1624]/70 ${className}`}
        aria-label={alt}
      >
        <Icon className="w-6 h-6 text-[#8F6314]" />
        <span className="text-[11px] font-medium text-[#755057] px-2 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={`object-cover bg-[#F3ECE1] ${className}`}
    />
  );
};
