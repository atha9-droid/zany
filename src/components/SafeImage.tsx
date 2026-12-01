import React, { useState } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  label?: string;
  className?: string;
  priority?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  label = 'ZanFest Editorial',
  className = 'w-full h-full object-cover',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#1A1728] via-[#2B2246] to-[#111019] flex flex-col justify-between p-5 text-white ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="text-[11px] font-mono text-violet-300/80 tracking-wider uppercase">
          {label}
        </div>
        <div className="font-display text-lg font-semibold leading-snug text-white/90 line-clamp-2">
          {alt}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
