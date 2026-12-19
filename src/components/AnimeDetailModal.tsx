import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Download,
  ExternalLink,
  Loader2,
  Play,
  Plus,
  X,
} from 'lucide-react';
import {
  fetchAnimeEpisodes,
  type AnimeCatalogItem,
  type AnimeEpisodeItem,
} from '../lib/jikanApi';
import type { CustomMediaInput, LanguageVersion, MediaItem } from '../types/media';

interface AnimeDetailModalProps {
  anime: AnimeCatalogItem;
  linkedItems: MediaItem[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onAddSource: (input: CustomMediaInput) => Promise<void>;
  onPlayLinked: (item: MediaItem, version?: LanguageVersion) => void;
  onClose: () => void;
}

export function AnimeDetailModal({
  anime,
  linkedItems,
  isSignedIn,
  onSignIn,
  onAddSource,
  onPlayLinked,
  onClose,
}: AnimeDetailModalProps) {
  const [episodes, setEpisodes] = useState<AnimeEpisodeItem[]>([]);
  const [epPage, setEpPage] = useState(1);
  const [hasMoreEps, setHasMoreEps] = useState(false);
  const [loadingEps, setLoadingEps] = useState(true);
  const [epError, setEpError] = useState<string | null>(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  // Inline attach-episode form state
  const [seasonNum, setSeasonNum] = useState('1');
  const [epNum, setEpNum] = useState('1');
  const [epLabel, setEpLabel] = useState('');
  const [urlVo, setUrlVo] = useState('');
  const [urlVf, setUrlVf] = useState('');
  const [subUrl, setSubUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setLoadingEps(true);
    setEpError(null);

    fetchAnimeEpisodes(anime.malId, 1)
      .then((res) => {
        if (cancelled) return;
        setEpisodes(res.episodes);
        setHasMoreEps(res.hasNextPage);
        setEpPage(1);
      })
      .catch((err) => {
        if (cancelled) return;
        setEpError(
          err instanceof Error ? err.message : 'Liste des épisodes indisponible.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingEps(false);
      });

    return () => {
      cancelled = true;
    };
  }, [anime.malId]);

  const matchingSources = useMemo(() => {
    const key = anime.title.toLowerCase();
    const eng = (anime.titleEnglish || '').toLowerCase();
    return linkedItems.filter((m) => {
      const t = m.title.toLowerCase();
      return t.includes(key) || (eng.length > 2 && t.includes(eng));
    });
  }, [anime.title, anime.titleEnglish, linkedItems]);

  const loadMoreEpisodes = async () => {
    setLoadingEps(true);
    try {
      const nextPage = epPage + 1;
      const res = await fetchAnimeEpisodes(anime.malId, nextPage);
      setEpisodes((prev) => [...prev, ...res.episodes]);
      setHasMoreEps(res.hasNextPage);
      setEpPage(nextPage);
    } catch {
      setEpError('Erreur lors du chargement des épisodes suivants.');
    } finally {
      setLoadingEps(false);
    }
  };

  const handleAttachEpisode = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveOk(false);

    if (!isSignedIn) {
      onSignIn();
      return;
    }
    if (!urlVo.trim().startsWith('https://')) {
      setSaveError('L’URL vidéo principale doit commencer par https://');
      return;
    }
    if (urlVf.trim() && !urlVf.trim().startsWith('https://')) {
      setSaveError('L’URL vidéo VF doit commencer par https://');
      return;
    }

    const s = Math.max(1, Number(seasonNum) || 1);
    const ep = Math.max(1, Number(epNum) || 1);
    const fullTitle = `${anime.title} — S${s} Ép.${ep}${epLabel.trim() ? ` · ${epLabel.trim()}` : ''}`;
    const versions: LanguageVersion[] = urlVf.trim() ? ['VF', 'VO', 'VOSTFR'] : ['VO', 'VOSTFR'];

    setSaving(true);
    try {
      await onAddSource({
        title: fullTitle.slice(0, 160),
        type: 'series',
        genre: anime.genres[0] || 'Animation',
        year: anime.year || 2025,
        durationMin: 24,
        director: anime.studios[0] || 'Bibliothèque personnelle',
        synopsis: anime.synopsis.slice(0, 1000),
        versions,
        streamUrlVo: urlVo.trim(),
        streamUrlVf: urlVf.trim() || undefined,
        subtitleFrUrl: subUrl.trim() || undefined,
        posterUrl: anime.posterUrl?.startsWith('https://') ? anime.posterUrl : undefined,
        accentHex: anime.accentHex || '#E11D48',
      });
      setSaveOk(true);
      setEpNum(String(ep + 1));
      setEpLabel('');
      setUrlVo('');
      setUrlVf('');
      setSubUrl('');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Impossible d’enregistrer cet épisode.'
      );
    } finally {
      setSaving(false);
    }
  };

  const encodedQuery = encodeURIComponent(anime.titleEnglish || anime.title);
  const officialWatchLinks = [
    {
      name: 'Crunchyroll (VF / VOSTFR)',
      url: `https://www.crunchyroll.com/fr/search?q=${encodedQuery}`,
    },
    {
      name: 'ADN (VF / VOSTFR)',
      url: 'https://animationdigitalnetwork.com/',
    },
    {
      name: 'Netflix',
      url: `https://www.netflix.com/search?q=${encodedQuery}`,
    },
    {
      name: 'Où regarder en streaming',
      url: `https://www.justwatch.com/fr/recherche?q=${encodedQuery}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Détails de ${anime.title}`}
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

        {/* Top banner / built-in trailer player */}
        {showTrailer && anime.trailerEmbedUrl ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              src={anime.trailerEmbedUrl}
              title={`Bande-annonce de ${anime.title}`}
              className="h-full w-full"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex flex-col gap-6 bg-gradient-to-b from-zinc-900 to-[#111115] p-6 sm:flex-row sm:items-end md:p-10">
            <div className="aspect-[3/4] w-36 shrink-0 overflow-hidden rounded-lg bg-[#141418] shadow-xl sm:w-44">
              {anime.posterUrl && !imgFailed ? (
                <img
                  src={anime.posterUrl}
                  alt={`Affiche de ${anime.title}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full flex-col justify-between bg-[#121216] p-4"
                  style={{
                    backgroundImage: `radial-gradient(circle at 22% 18%, ${anime.accentHex || '#E11D48'}45 0%, transparent 62%)`,
                  }}
                >
                  <span className="text-[11px] font-medium text-zinc-300">
                    {anime.genres[0] || 'Manga'}
                  </span>
                  <span className="font-display text-sm leading-tight font-bold text-white">
                    {anime.title}
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <p className="text-xs font-medium text-zinc-400">
                {anime.type} · {anime.status}
                {anime.year > 0 ? ` · ${anime.year}` : ''}
                {anime.episodesCount ? ` · ${anime.episodesCount} épisodes` : ''}
                {' · '}
                <span className="font-mono tabular-nums text-zinc-200">{anime.score}/10</span>
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                {anime.title}
              </h2>
              {anime.titleEnglish && anime.titleEnglish !== anime.title && (
                <p className="text-xs text-zinc-400">{anime.titleEnglish}</p>
              )}
              <p className="text-xs text-zinc-300">
                {anime.genres.join(' · ')}
                {anime.studios.length > 0 ? ` — ${anime.studios.join(', ')}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {matchingSources.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onPlayLinked(matchingSources[0], matchingSources[0].versions[0])}
                    className="flex cursor-pointer items-center gap-2 rounded-md bg-[#E11D48] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Regarder ici</span>
                  </button>
                )}
                {anime.trailerEmbedUrl && (
                  <button
                    type="button"
                    onClick={() => setShowTrailer(true)}
                    className={`flex cursor-pointer items-center gap-2 rounded-md px-5 py-2.5 text-xs font-semibold transition-colors ${
                      matchingSources.length > 0
                        ? 'border border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-zinc-500'
                        : 'bg-[#E11D48] text-white hover:bg-[#BE123C]'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Bande-annonce</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Ajouter un épisode (VF / VO)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-8 p-6 md:p-10">
          {/* Attached personal playable episodes right inside cabrinomovie */}
          {matchingSources.length > 0 && (
            <div className="space-y-3 rounded-lg border border-zinc-800 bg-[#141418] p-5">
              <h3 className="font-display text-sm font-semibold text-white">
                Épisodes jouables dans cabrinomovie ({matchingSources.length})
              </h3>
              <div className="divide-y divide-zinc-800/70">
                {matchingSources.map((src) => {
                  const canDownload = !src.streamUrlVo.toLowerCase().includes('.m3u8');
                  return (
                    <div
                      key={src.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-100">{src.title}</p>
                        <p className="text-xs text-zinc-400">{src.versions.join(' / ')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onPlayLinked(src, src.versions[0])}
                          className="flex cursor-pointer items-center gap-1.5 rounded-md bg-[#E11D48] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#BE123C]"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>Lire</span>
                        </button>
                        {canDownload && (
                          <a
                            href={src.streamUrlVo}
                            download
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 rounded-md border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 hover:text-white"
                          >
                            <Download className="h-3 w-3" />
                            <span>Télécharger</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inline attach episode form */}
          {showAddForm && (
            <form
              onSubmit={handleAttachEpisode}
              className="space-y-4 rounded-lg border border-zinc-700 bg-[#141418] p-5"
            >
              <div className="space-y-1">
                <h3 className="font-display text-sm font-semibold text-white">
                  Lire un épisode directement dans cabrinomovie
                </h3>
                <p className="text-xs text-zinc-400">
                  Collez vos propres liens légaux MP4, WebM ou HLS (.m3u8) pour lancer la lecture
                  et le téléchargement sans quitter la plateforme.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">Saison</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={seasonNum}
                    onChange={(e) => setSeasonNum(e.target.value)}
                    className="font-mono w-full rounded-md border border-zinc-800 bg-[#0A0A0C] px-3 py-2 text-xs text-white focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">Épisode</label>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={epNum}
                    onChange={(e) => setEpNum(e.target.value)}
                    className="font-mono w-full rounded-md border border-zinc-800 bg-[#0A0A0C] px-3 py-2 text-xs text-white focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">Titre (optionnel)</label>
                  <input
                    type="text"
                    value={epLabel}
                    onChange={(e) => setEpLabel(e.target.value)}
                    placeholder="Ex. Le début"
                    className="w-full rounded-md border border-zinc-800 bg-[#0A0A0C] px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-[11px] text-zinc-400">
                    URL vidéo VO (HTTPS, MP4 ou .m3u8) *
                  </label>
                  <input
                    type="url"
                    required
                    value={urlVo}
                    onChange={(e) => setUrlVo(e.target.value)}
                    placeholder="https://exemple.com/episode-vo.mp4"
                    className="font-mono w-full rounded-md border border-zinc-800 bg-[#0A0A0C] px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] text-zinc-400">
                    URL vidéo VF (optionnel, HTTPS)
                  </label>
                  <input
                    type="url"
                    value={urlVf}
                    onChange={(e) => setUrlVf(e.target.value)}
                    placeholder="https://exemple.com/episode-vf.mp4"
                    className="font-mono w-full rounded-md border border-zinc-800 bg-[#0A0A0C] px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">
                    Sous-titres FR (.vtt)
                  </label>
                  <input
                    type="url"
                    value={subUrl}
                    onChange={(e) => setSubUrl(e.target.value)}
                    placeholder="https://exemple.com/fr.vtt"
                    className="font-mono w-full rounded-md border border-zinc-800 bg-[#0A0A0C] px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
              </div>

              {saveError && <p className="text-xs text-red-300">{saveError}</p>}
              {saveOk && (
                <p className="text-xs text-emerald-300">
                  Épisode enregistré. Vous pouvez le lancer ci-dessus directement dans cabrinomovie.
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-md bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BE123C] disabled:opacity-50"
                >
                  {isSignedIn ? (saving ? 'Ajout…' : 'Enregistrer et lire ici') : 'Se connecter pour ajouter'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="cursor-pointer rounded-md px-3 py-2 text-xs text-zinc-400 hover:text-white"
                >
                  Annuler
                </button>
              </div>
            </form>
          )}

          {/* Synopsis */}
          <p className="text-[15px] leading-relaxed text-zinc-300">{anime.synopsis}</p>

          {/* Official VF/VOSTFR watch links */}
          <div className="space-y-3 border-t border-zinc-800/80 pt-6">
            <div className="space-y-1">
              <h3 className="font-display text-sm font-semibold text-white">
                Diffusion officielle VF / VOSTFR
              </h3>
              <p className="text-xs leading-relaxed text-zinc-400">
                cabrinomovie n’héberge pas d’épisodes commerciaux piratés. Pour le streaming légal
                et le téléchargement hors ligne officiel de cette série :
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {officialWatchLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:text-white"
                >
                  <span>{link.name}</span>
                  <ExternalLink className="h-3 w-3 text-zinc-400" />
                </a>
              ))}
            </div>
          </div>

          {/* Complete Episodes Guide */}
          <div className="space-y-3 border-t border-zinc-800/80 pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Guide complet des épisodes
              </h3>
              <span className="font-mono text-xs tabular-nums text-zinc-500">
                {episodes.length} chargés
              </span>
            </div>

            {loadingEps && episodes.length === 0 ? (
              <div className="flex items-center gap-2 py-6 text-xs text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin text-[#E11D48]" />
                <span>Chargement de la liste des épisodes…</span>
              </div>
            ) : epError ? (
              <p className="text-xs text-zinc-400">{epError}</p>
            ) : episodes.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Aucun détail d’épisode individuel référencé (film unique ou série hors Jikan).
              </p>
            ) : (
              <>
                <div className="divide-y divide-zinc-800/70">
                  {episodes.map((ep) => (
                    <div
                      key={ep.number}
                      className="flex items-baseline justify-between gap-4 py-3 text-xs"
                    >
                      <div className="flex min-w-0 items-baseline gap-3">
                        <span className="font-mono w-10 shrink-0 tabular-nums text-zinc-500">
                          Ép.{ep.number}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-100">{ep.title}</p>
                          {(ep.aired || ep.filler || ep.recap) && (
                            <p className="mt-0.5 text-[11px] text-zinc-500">
                              {[
                                ep.aired || '',
                                ep.filler ? 'Filler' : '',
                                ep.recap ? 'Récapitulatif' : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>
                      {ep.score ? (
                        <span className="font-mono shrink-0 tabular-nums text-zinc-400">
                          {ep.score.toFixed(1)}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
                {hasMoreEps && (
                  <button
                    type="button"
                    disabled={loadingEps}
                    onClick={() => void loadMoreEpisodes()}
                    className="mt-2 cursor-pointer rounded-md border border-zinc-700 bg-[#141418] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white disabled:opacity-50"
                  >
                    {loadingEps ? 'Chargement…' : 'Charger plus d’épisodes'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
