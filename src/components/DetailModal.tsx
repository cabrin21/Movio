import { useEffect, useState } from 'react';
import { Bookmark, Check, Download, Loader2, Play, Server, Trash2, X } from 'lucide-react';
import { resolveArchiveStreams } from '../lib/archiveApi';
import type {
  Episode,
  LanguageVersion,
  MediaItem,
  PlaybackProgressRecord,
  StreamSource,
} from '../types/media';
import { formatDuration, formatMinutes } from '../lib/subtitles';
import { PosterArtwork } from './PosterArtwork';

interface DetailModalProps {
  item: MediaItem;
  inWatchlist: boolean;
  progress?: PlaybackProgressRecord;
  onClose: () => void;
  onToggleWatchlist: (item: MediaItem) => void;
  onPlay: (
    item: MediaItem,
    version: LanguageVersion,
    episodeId?: string,
    sourceId?: string
  ) => void;
  onDeleteCustom?: (id: string) => void;
}

export function DetailModal({
  item,
  inWatchlist,
  progress,
  onClose,
  onToggleWatchlist,
  onPlay,
  onDeleteCustom,
}: DetailModalProps) {
  const [selectedVersion, setSelectedVersion] = useState<LanguageVersion>(
    progress?.version && item.versions.includes(progress.version)
      ? progress.version
      : item.versions[0] || 'VO'
  );
  const [resolvedSources, setResolvedSources] = useState<StreamSource[]>(item.sources || []);
  const [resolvedEpisodes, setResolvedEpisodes] = useState<Episode[]>(item.episodes || []);
  const [resolvedDuration, setResolvedDuration] = useState<number>(item.durationMin);
  const [selectedSourceId, setSelectedSourceId] = useState<string | undefined>(
    item.sources?.[0]?.id
  );
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Dynamically resolve real MP4 files & episode lists for live Internet Archive entries
  useEffect(() => {
    if (!item.archiveId) return;
    let cancelled = false;
    setResolving(true);
    setResolveError(null);

    resolveArchiveStreams(item.archiveId)
      .then((res) => {
        if (cancelled) return;
        setResolvedSources(res.sources);
        setSelectedSourceId(res.sources[0]?.id);
        if (res.episodes.length > 0) setResolvedEpisodes(res.episodes);
        if (res.durationMin > 0) setResolvedDuration(res.durationMin);
      })
      .catch((err) => {
        if (cancelled) return;
        setResolveError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger la liste des flux de cette archive.'
        );
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });

    return () => {
      cancelled = true;
    };
  }, [item.archiveId]);

  const hasResume = Boolean(progress && progress.positionSec > 5 && !progress.completed);

  const enrichedItem: MediaItem = {
    ...item,
    durationMin: resolvedDuration,
    sources: resolvedSources.length > 0 ? resolvedSources : item.sources,
    episodes: resolvedEpisodes.length > 0 ? resolvedEpisodes : item.episodes,
  };

  const typeLabel =
    item.type === 'anime' ? 'Animé' : item.type === 'series' ? 'Série' : 'Film';

  const activeDownloadUrl = (() => {
    const picked = resolvedSources.find((s) => s.id === selectedSourceId);
    const candidate =
      picked?.url ||
      (selectedVersion === 'VF' && item.streamUrlVf ? item.streamUrlVf : item.streamUrlVo);
    if (!candidate || candidate.toLowerCase().includes('.m3u8')) return null;
    return candidate;
  })();

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Détails de ${item.title}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cinema-scroll relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-zinc-800 bg-[#111115] shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-4 right-4 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/65 text-zinc-100 backdrop-blur-sm transition-colors hover:bg-black"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Widescreen header art */}
        <div className="relative h-64 w-full overflow-hidden bg-[#141418] sm:h-80">
          <PosterArtwork item={item} showTitleOnFallback={false} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111115] via-[#111115]/50 to-transparent" />
          <div className="absolute right-6 bottom-6 left-6 space-y-2 md:right-10 md:left-10">
            <p className="text-xs font-medium tracking-wide text-zinc-300">
              {typeLabel} · {item.genre} ·{' '}
              <span className="font-mono tabular-nums">{item.year}</span> ·{' '}
              {formatMinutes(resolvedDuration)} · {item.quality}
              {item.providerName ? ` · ${item.providerName}` : ''}
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              {item.title}
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-8 p-6 md:p-10">
          {/* Action bar + version switcher */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={resolving}
              onClick={() =>
                onPlay(
                  enrichedItem,
                  selectedVersion,
                  progress?.episodeId || resolvedEpisodes[0]?.id,
                  selectedSourceId
                )
              }
              className="flex cursor-pointer items-center gap-2 rounded-md bg-[#E11D48] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60"
            >
              {resolving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              <span>
                {resolving
                  ? 'Chargement des sources…'
                  : hasResume && progress
                  ? `Reprendre (${formatDuration(progress.positionSec)})`
                  : 'Regarder maintenant'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWatchlist(item)}
              className={`flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition-colors ${
                inWatchlist
                  ? 'border-zinc-500 bg-zinc-800 text-white'
                  : 'border-zinc-700 bg-transparent text-zinc-200 hover:border-zinc-500 hover:text-white'
              }`}
            >
              {inWatchlist ? (
                <>
                  <Check className="h-4 w-4 text-[#FB7185]" />
                  <span>Dans ma liste</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  <span>Ma liste</span>
                </>
              )}
            </button>

            {activeDownloadUrl && (
              <a
                href={activeDownloadUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-md border border-zinc-700 bg-transparent px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
              >
                <Download className="h-4 w-4" />
                <span>Télécharger</span>
              </a>
            )}

            {/* Segmented language version selector */}
            <div className="ml-auto flex items-center gap-1 rounded-md border border-zinc-800 bg-[#0A0A0C] p-1">
              {item.versions.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelectedVersion(v)}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedVersion === v
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {resolveError && (
            <p className="rounded-md border border-amber-900/70 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-200">
              {resolveError}
            </p>
          )}

          {/* Server / Provider selector */}
          {resolvedSources.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <Server className="h-3.5 w-3.5" />
                <span>Serveurs disponibles</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {resolvedSources.map((src) => {
                  const active = selectedSourceId === src.id;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setSelectedSourceId(src.id)}
                      className={`cursor-pointer rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                          : 'border-zinc-800 bg-[#141418] text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      {src.serverName}
                      {src.quality ? ` · ${src.quality}` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Synopsis & metadata grid */}
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <p className="text-[15px] leading-relaxed text-zinc-300 md:col-span-2">
              {item.synopsis || 'Aucun synopsis renseigné pour ce titre.'}
            </p>
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-zinc-500">Réalisation / Source</dt>
                <dd className="mt-0.5 font-medium text-zinc-200">{item.director}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Fournisseur</dt>
                <dd className="mt-0.5 text-zinc-200">{item.providerName || 'cabrinomovie'}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Note / Qualité</dt>
                <dd className="font-mono mt-0.5 text-zinc-200 tabular-nums">
                  {item.rating} · {item.quality}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Licence</dt>
                <dd className="mt-0.5 text-zinc-400">{item.licenseLabel}</dd>
              </div>
            </dl>
          </div>

          {/* Episodes list for series & multi-file archives */}
          {resolvedEpisodes.length > 0 && (
            <div className="space-y-3 border-t border-zinc-800/80 pt-6">
              <h3 className="font-display text-lg font-semibold text-white">
                Épisodes disponibles · {resolvedEpisodes.length}
              </h3>
              <div className="divide-y divide-zinc-800/70">
                {resolvedEpisodes.map((ep) => {
                  const isCurrent = progress?.episodeId === ep.id;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => onPlay(enrichedItem, selectedVersion, ep.id, selectedSourceId)}
                      className="group flex w-full cursor-pointer items-start gap-4 py-4 text-left transition-colors hover:bg-zinc-900/50"
                    >
                      <span className="font-mono mt-0.5 w-6 shrink-0 text-sm text-zinc-500 tabular-nums">
                        {String(ep.number).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-display text-sm font-semibold text-zinc-100 group-hover:text-white">
                            {ep.title}
                            {isCurrent ? ' · En cours' : ''}
                          </span>
                          <span className="font-mono shrink-0 text-xs text-zinc-400 tabular-nums">
                            {ep.durationMin} min
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                          {ep.synopsis}
                        </p>
                      </div>
                      <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-zinc-300 transition-colors group-hover:border-[#E11D48] group-hover:bg-[#E11D48] group-hover:text-white">
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {item.isCustom && onDeleteCustom && (
            <div className="flex justify-end border-t border-zinc-800/80 pt-5">
              <button
                type="button"
                onClick={() => {
                  onDeleteCustom(item.id);
                  onClose();
                }}
                className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 px-3.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-red-900 hover:bg-red-950/40 hover:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Supprimer de ma bibliothèque</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
