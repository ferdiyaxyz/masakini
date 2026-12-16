'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Coffee, Loader2, UtensilsCrossed } from 'lucide-react';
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
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [erroredSrc, setErroredSrc] = useState<string | null>(null);

  const isLoaded = Boolean(src && loadedSrc === src);
  const hasError = Boolean(src && erroredSrc === src);

  const checkCached = useCallback(
    (node: HTMLImageElement | null) => {
      imgRef.current = node;
      if (node && src && node.complete && node.naturalWidth > 0) {
        setLoadedSrc(src);
      }
    },
    [src]
  );

  useEffect(() => {
    const node = imgRef.current;
    if (node && src && node.complete && node.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  if (!src || hasError) {
    const Icon = kategori === 'Minuman' ? Coffee : UtensilsCrossed;
    return (
      <div
        className={`bg-gradient-to-br from-[#F5ECEA] via-[#FBF8F6] to-[#EBDAD6] flex flex-col items-center justify-center gap-1.5 text-[#B81B18]/80 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon aria-hidden="true" className="w-6 h-6 text-[#D5211E]" />
        <span className="text-[11px] font-medium text-[#664848] px-2 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F5ECEA] ${className}`} aria-busy={!isLoaded}>
      {!isLoaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-[#F5ECEA] animate-pulse">
          <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin text-[#D5211E]" />
          <span className="text-[10px] font-medium text-[#664848]">Memuat...</span>
        </div>
      )}
      <img
        ref={checkCached}
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onLoad={() => setLoadedSrc(src)}
        onError={() => setErroredSrc(src)}
        className={`w-full h-full object-cover object-center [image-rendering:-webkit-optimize-contrast] transition-opacity duration-200 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
