import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import {
  ANIME_GENRE_OPTIONS,
  filterStarterCatalog,
  POPULAR_MANGA_QUICK_SEARCHES,
  searchAnimeCatalog,
  STARTER_MANGA_CATALOG,
  type AnimeCatalogItem,
} from '../lib/jikanApi';
import type {
  CustomMediaInput,
  LanguageVersion,
  MediaItem,
  PlaybackProgressRecord,
} from '../types/media';
import { MediaCard } from './MediaCard';
import { AnimeDetailModal } from './AnimeDetailModal';

interface AnimeBrowserViewProps {
  playableAnimes: MediaItem[];
  customItems: MediaItem[];
  progressMap: Record<string, PlaybackProgressRecord>;
  isSignedIn: boolean;
  onSignIn: () => void;
  onAddSource: (input: CustomMediaInput) => Promise<void>;
  onSelectPlayable: (item: MediaItem) => void;
  onQuickPlayPlayable: (item: MediaItem, version?: LanguageVersion) => void;
}

function MangaPosterTile({ anime }: { anime: AnimeCatalogItem }) {
  const [failed, setFailed] = useState(false);

  if (anime.posterUrl && !failed) {
    return (
      <img
        src={anime.posterUrl}
        alt={`Affiche de ${anime.title}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
      />
    );
  }

  const accent = anime.accentHex || '#E11D48';
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#121216] p-4"
      style={{
        backgroundImage: `radial-gradient(circle at 22% 18%, ${accent}42 0%, transparent 60%), radial-gradient(circle at 80% 85%, ${accent}22 0%, transparent 55%)`,
      }}
    >
      <div className="text-[11px] font-medium text-zinc-300">
        {anime.genres[0] || 'Manga'}
        {anime.year > 0 ? ` · ${anime.year}` : ''}
      </div>
      <div className="space-y-1">
        <div className="font-display text-lg leading-tight font-bold tracking-tight text-white">
          {anime.title}
        </div>
        <div className="font-mono text-[11px] tabular-nums text-zinc-400">
          {anime.episodesCount ? `${anime.episodesCount} épisodes` : anime.status}
        </div>
      </div>
    </div>
  );
}

export function AnimeBrowserView({
  playableAnimes,
  customItems,
  progressMap,
  isSignedIn,
  onSignIn,
  onAddSource,
  onSelectPlayable,
  onQuickPlayPlayable,
}: AnimeBrowserViewProps) {
  const [query, setQuery] = useState('');
  const [selectedGenreId, setSelectedGenreId] = useState<string>('all');
  // Render instant starter catalog on frame 1 so the user NEVER stares at a blank spinner
  const [results, setResults] = useState<AnimeCatalogItem[]>(STARTER_MANGA_CATALOG);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [usingOfflineFallback, setUsingOfflineFallback] = useState(false);
  const [selectedAnime, setSelectedAnime] = useState<AnimeCatalogItem | null>(null);
  const requestIdRef = useRef(0);

  const loadCatalog = useCallback(
    async (q: string, genreKey: string, pageNum: number, append: boolean) => {
      const myReqId = ++requestIdRef.current;
      setLoading(true);

      // Immediately filter local starter set when switching filters/queries
      if (!append) {
        const instant = filterStarterCatalog(q, genreKey);
        if (instant.length > 0) setResults(instant);
      }

      try {
        const res = await searchAnimeCatalog({
          query: q,
          genreKey,
          page: pageNum,
          limit: 15,
        });
        if (myReqId !== requestIdRef.current) return;
        setResults((prev) => (append ? [...prev, ...res.items] : res.items));
        setHasNextPage(res.hasNextPage);
        setPage(pageNum);
        setUsingOfflineFallback(res.source === 'local');
      } finally {
        if (myReqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCatalog(query, selectedGenreId, 1, false);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, selectedGenreId, loadCatalog]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-5 pt-28 pb-20 md:px-10">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white">
          Mangas & Animés de tous genres
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
          Explorez Naruto, Black Clover, Avatar, One Piece, Demon Slayer et des milliers de séries
          avec guides d’épisodes, bandes-annonces et liens officiels VF / VOSTFR. En bas de page,
          retrouvez les animés libres de droits lisibles et téléchargeables directement sur
          cabrinomovie.
        </p>
      </div>

      {/* Search + quick chips */}
      <div className="space-y-4 border-b border-zinc-800/80 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full md:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher Naruto, Black Clover, Avatar, One Piece…"
              className="w-full rounded-md border border-zinc-800 bg-[#141418] py-2 pr-9 pl-10 text-sm text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Effacer"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-zinc-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {loading && (
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D48]" />
              <span>Actualisation du catalogue…</span>
            </div>
          )}
        </div>

        {/* Popular franchises quick search */}
        <div className="cinema-scroll flex items-center gap-2 overflow-x-auto pb-1">
          {POPULAR_MANGA_QUICK_SEARCHES.map((term) => {
            const active = query.toLowerCase() === term.toLowerCase();
            return (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(active ? '' : term)}
                className={`shrink-0 cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                    : 'border-zinc-800 bg-[#141418] text-zinc-300 hover:border-zinc-600 hover:text-white'
                }`}
              >
                {term}
              </button>
            );
          })}
        </div>

        {/* Genre tabs */}
        <div className="cinema-scroll flex items-center gap-2 overflow-x-auto pb-1">
          {ANIME_GENRE_OPTIONS.map((g) => {
            const active = selectedGenreId === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGenreId(g.id)}
                className={`shrink-0 cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results grid (always populated immediately!) */}
      <section className="space-y-5">
        {usingOfflineFallback && (
          <p className="text-xs text-zinc-400">
            Connexion lente détectée : affichage de la sélection principale (Naruto, Black Clover,
            Avatar, One Piece…). Utilisez la recherche pour réessayer en direct.
          </p>
        )}

        {results.length === 0 ? (
          <div className="rounded-xl border border-zinc-800/70 bg-[#111115] px-6 py-16 text-center">
            <p className="text-sm text-zinc-300">Aucun manga ou animé trouvé pour cette recherche.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedGenreId('all');
              }}
              className="mt-4 cursor-pointer rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
            >
              Réinitialiser
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {results.map((anime) => (
                <article key={`${anime.malId}-${anime.title}`} className="group flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedAnime(anime)}
                    className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden rounded-lg bg-[#141418] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                  >
                    <MangaPosterTile anime={anime} />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedAnime(anime)}
                    className="cursor-pointer space-y-0.5 text-left"
                  >
                    <h3 className="font-display truncate text-sm font-semibold text-zinc-100 group-hover:text-white">
                      {anime.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-zinc-400">
                      <span className="font-mono tabular-nums text-zinc-200">{anime.score}</span>
                      {anime.year > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{anime.year}</span>
                        </>
                      )}
                      {anime.episodesCount ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{anime.episodesCount} ép.</span>
                        </>
                      ) : null}
                    </div>
                  </button>
                </article>
              ))}
            </div>

            {hasNextPage && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void loadCatalog(query, selectedGenreId, page + 1, true)}
                  className="cursor-pointer rounded-md border border-zinc-700 bg-[#141418] px-6 py-2.5 text-xs font-semibold text-zinc-100 hover:border-zinc-500 hover:bg-zinc-900 disabled:opacity-50"
                >
                  {loading ? 'Chargement…' : 'Charger plus de mangas'}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Playable & Downloadable Free Animation Shelf */}
      {playableAnimes.length > 0 && (
        <section className="space-y-4 border-t border-zinc-800/80 pt-10">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold tracking-tight text-white">
              Animés en lecture et téléchargement libre
            </h2>
            <p className="text-xs text-zinc-400">
              Ces films et séries d’animation du domaine public ou Creative Commons se lancent et se
              téléchargent directement en MP4.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {playableAnimes.map((item) => (
              <MediaCard
                key={item.id}
                item={item}
                progress={progressMap[item.id]}
                onSelect={onSelectPlayable}
                onQuickPlay={onQuickPlayPlayable}
              />
            ))}
          </div>
        </section>
      )}

      {selectedAnime && (
        <AnimeDetailModal
          anime={selectedAnime}
          linkedItems={customItems}
          isSignedIn={isSignedIn}
          onSignIn={onSignIn}
          onAddSource={onAddSource}
          onPlayLinked={(m, v) => {
            setSelectedAnime(null);
            onQuickPlayPlayable(m, v);
          }}
          onClose={() => setSelectedAnime(null)}
        />
      )}
    </div>
  );
}
