import { Play } from 'lucide-react';
import type { MediaItem, PlaybackProgressRecord } from '../types/media';
import { formatDuration, formatMinutes } from '../lib/subtitles';
import { PosterArtwork } from './PosterArtwork';

interface MediaCardProps {
  item: MediaItem;
  progress?: PlaybackProgressRecord;
  onSelect: (item: MediaItem) => void;
  onQuickPlay: (item: MediaItem) => void;
}

export function MediaCard({ item, progress, onSelect, onQuickPlay }: MediaCardProps) {
  const ratio =
    progress && progress.durationSec > 0
      ? Math.min(100, Math.round((progress.positionSec / progress.durationSec) * 100))
      : 0;

  return (
    <article className="group flex flex-col gap-2.5">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(item);
          }
        }}
        className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden rounded-lg bg-[#141418] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0C]"
      >
        <PosterArtwork
          item={item}
          className="transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />

        {/* Subtle bottom scrim for hover play affordance */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-60 transition-opacity duration-200 group-hover:opacity-95" />

        {/* Hover quick-play control */}
        <button
          type="button"
          aria-label={`Lire ${item.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onQuickPlay(item);
          }}
          className="absolute right-3 bottom-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#E11D48] text-white opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100 hover:scale-105 hover:bg-[#BE123C] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </button>

        {/* Resume progress bar (only when in progress) */}
        {ratio > 2 && !progress?.completed && (
          <div className="absolute right-0 bottom-0 left-0 h-1 bg-zinc-800/90">
            <div className="h-full bg-[#E11D48]" style={{ width: `${ratio}%` }} />
          </div>
        )}
      </div>

      {/* Unboxed editorial metadata (zero pills) */}
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="cursor-pointer space-y-0.5 text-left focus-visible:outline-none"
      >
        <h3 className="font-display truncate text-sm font-semibold tracking-tight text-zinc-100 transition-colors group-hover:text-white">
          {item.title}
        </h3>
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-400">
          <span className="font-mono tabular-nums">{item.year}</span>
          {item.durationMin > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-zinc-300">
                {formatMinutes(item.durationMin)}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="truncate">{item.genre}</span>
          <span aria-hidden="true">·</span>
          <span className="text-zinc-300">{item.versions.join(' / ')}</span>
        </div>
        {progress && progress.positionSec > 5 && !progress.completed && (
          <p className="font-mono text-[11px] tabular-nums text-zinc-500">
            Reprise à {formatDuration(progress.positionSec)}
          </p>
        )}
      </button>
    </article>
  );
}
