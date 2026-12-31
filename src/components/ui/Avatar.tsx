import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

const tonePalette = [
  'bg-[#1D4ED8] text-white',
  'bg-[#0D9488] text-white',
  'bg-[#4F46E5] text-white',
  'bg-[#0B1F3A] text-white',
  'bg-[#B45309] text-white',
  'bg-[#047857] text-white',
];

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return tonePalette[Math.abs(hash) % tonePalette.length];
}

export function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const validSrc = src && !imgError ? src.trim() : '';

  if (validSrc) {
    return (
      <img
        src={validSrc}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClasses[size]} rounded-full object-cover object-top shrink-0 border border-[#E2E8F0] bg-[#E2E8F0]`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClasses[size]} ${getTone(name)} rounded-full flex items-center justify-center font-semibold tracking-tight shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
