import { useState } from 'react';
import type { MediaItem } from '../types/media';

interface PosterArtworkProps {
  item: MediaItem;
  className?: string;
  showTitleOnFallback?: boolean;
}

export function PosterArtwork({
  item,
  className = '',
  showTitleOnFallback = true,
}: PosterArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.posterUrl && !imgFailed) {
    return (
      <img
        src={item.posterUrl}
        alt={`Affiche de ${item.title}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const pattern = item.posterPattern || 'monolith';
  const accent = item.accentHex || '#E11D48';

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#121216] p-5 ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 20% 15%, ${accent}38 0%, transparent 58%), radial-gradient(circle at 85% 90%, ${accent}22 0%, transparent 55%)`,
      }}
    >
      {/* Bespoke minimalist geometric cinema motif */}
      <svg
        viewBox="0 0 240 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
      >
        {pattern === 'orbital' && (
          <g fill="none" stroke={accent} strokeWidth="1.2">
            <circle cx="120" cy="145" r="46" />
            <circle cx="120" cy="145" r="78" strokeOpacity="0.6" />
            <circle cx="120" cy="145" r="112" strokeOpacity="0.3" />
            <line x1="20" y1="145" x2="220" y2="145" strokeOpacity="0.25" />
          </g>
        )}
        {pattern === 'monolith' && (
          <g fill="none" stroke="#F4F4F5" strokeOpacity="0.22" strokeWidth="1">
            <rect x="64" y="42" width="112" height="196" />
            <rect x="86" y="66" width="68" height="148" stroke={accent} strokeOpacity="0.6" />
            <line x1="0" y1="238" x2="240" y2="238" />
          </g>
        )}
        {pattern === 'waves' && (
          <g fill="none" stroke={accent} strokeWidth="1.2" strokeOpacity="0.55">
            <path d="M-10 190 Q60 150 120 190 T250 190" />
            <path d="M-10 212 Q60 172 120 212 T250 212" strokeOpacity="0.45" />
            <path d="M-10 234 Q60 194 120 234 T250 234" strokeOpacity="0.3" />
            <path d="M-10 256 Q60 216 120 256 T250 256" strokeOpacity="0.2" />
          </g>
        )}
        {pattern === 'horizon' && (
          <g fill="none" stroke={accent} strokeWidth="1.2">
            <line x1="0" y1="176" x2="240" y2="176" strokeOpacity="0.7" />
            <circle cx="120" cy="176" r="38" strokeOpacity="0.45" />
            <line x1="0" y1="196" x2="240" y2="196" stroke="#F4F4F5" strokeOpacity="0.16" />
            <line x1="0" y1="216" x2="240" y2="216" stroke="#F4F4F5" strokeOpacity="0.12" />
          </g>
        )}
      </svg>

      {showTitleOnFallback && (
        <>
          <div className="relative z-10 text-xs font-medium tracking-wide text-zinc-400">
            {item.genre} · {item.year}
          </div>
          <div className="relative z-10 space-y-1.5">
            <div className="font-display text-xl leading-tight font-semibold tracking-tight text-zinc-100">
              {item.title}
            </div>
            <div className="text-xs text-zinc-400">{item.director}</div>
          </div>
        </>
      )}
    </div>
  );
}
