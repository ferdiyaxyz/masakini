'use client';

import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'on-dark' | 'on-light';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-9 h-9 rounded-lg p-1.5', img: 24 },
  md: { box: 'w-11 h-11 rounded-xl p-2', img: 28 },
  lg: { box: 'w-14 h-14 rounded-2xl p-2.5', img: 36 },
} as const;

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 'md',
  variant = 'on-dark',
  className = '',
}) => {
  const dim = SIZE_MAP[size];
  const isOnDark = variant === 'on-dark';

  return (
    <div
      className={`${dim.box} flex items-center justify-center shrink-0 shadow-sm ${
        isOnDark
          ? 'bg-white border border-white/25'
          : 'bg-[#D5211E] border border-[#B81B18]'
      } ${className}`}
    >
      <img
        src={isOnDark ? '/brand/masakini-m-red.png' : '/brand/masakini-m-white.png'}
        alt="Logo Masakini"
        width={dim.img}
        height={dim.img}
        className="w-full h-full object-contain"
      />
    </div>
  );
};

interface BrandWatermarkProps {
  tone?: 'red' | 'white';
  className?: string;
}

export const BrandWatermark: React.FC<BrandWatermarkProps> = ({
  tone = 'white',
  className = '',
}) => {
  return (
    <img
      src={tone === 'white' ? '/brand/masakini-m-white.png' : '/brand/masakini-m-red.png'}
      alt=""
      aria-hidden="true"
      width={360}
      height={360}
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
};
