/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  Info,
  Loader2,
  Play,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { ALL_GENRES, CURATED_CATALOG } from './data/catalog';
import { ARCHIVE_PROVIDER_OPTIONS, searchArchiveCatalog } from './lib/archiveApi';
import { useUserData } from './hooks/useUserData';
import { signInWithGoogle, signOutUser } from './lib/firebase';
import { formatMinutes } from './lib/subtitles';
import type { LanguageVersion, MediaItem, NavSection, ProviderId } from './types/media';
import { Header } from './components/Header';
import { MediaCard } from './components/MediaCard';
import { DetailModal } from './components/DetailModal';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { AddMediaView } from './components/AddMediaView';
import { AnimeBrowserView } from './components/AnimeBrowserView';
import { ProvidersModal } from './components/ProvidersModal';
import { ErrorBoundary } from './components/ErrorBoundary';

type VersionFilter = 'ALL' | LanguageVersion;

function StreamingApp() {
  const {
    user,
    authReady,
    loadingData,
    watchlistIds,
    progressMap,
    customItems,
    toggleWatchlist,
    saveProgress,
    addCustomMedia,
    deleteCustomMedia,
  } = useUserData();

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [activeProvider, setActiveProvider] = useState<ProviderId>('cinebox');
  const [searchQuery, setSearchQuery] = useState('');
  const [versionFilter, setVersionFilter] = useState<VersionFilter>('ALL');
  const [genreFilter, setGenreFilter] = useState<string>('Tous');
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [providersOpen, setProvidersOpen] = useState(false);
  const [playerState, setPlayerState] = useState<{
    item: MediaItem;
    version: LanguageVersion;
    episodeId?: string;
    sourceId?: string;
    startSec: number;
  } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  // Live Internet Archive catalog state
  const [archiveItems, setArchiveItems] = useState<MediaItem[]>([]);
  const [archiveNumFound, setArchiveNumFound] = useState(0);
  const [archivePage, setArchivePage] = useState(1);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);

  // Secondary auto-loaded Internet Archive shelves for Films / Séries tabs
  const [tabArchiveCache, setTabArchiveCache] = useState<
    Partial<Record<'movies' | 'series', MediaItem[]>>
  >({});
  const [tabArchiveLoading, setTabArchiveLoading] = useState(false);
  const [tabArchiveError, setTabArchiveError] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Fetch live full-length movies, series, anime, and VF entries from Archive.org
  const fetchArchive = useCallback(
    async (provider: Exclude<ProviderId, 'cinebox'>, q: string, pageNum: number, append: boolean) => {
      setArchiveLoading(true);
      setArchiveError(null);
      try {
        const res = await searchArchiveCatalog({
          provider,
          queryText: q,
          page: pageNum,
          rows: 15,
        });
        setArchiveItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setArchiveNumFound(res.numFound);
        setArchivePage(pageNum);
      } catch (err) {
        setArchiveError(
          err instanceof Error
            ? err.message
            : 'Le fournisseur Internet Archive est temporairement inaccessible.'
        );
      } finally {
        setArchiveLoading(false);
      }
    },
    []
  );

  // Trigger Archive.org search when provider changes or search updates (debounced)
  useEffect(() => {
    if (activeProvider === 'cinebox') return;
    const timer = window.setTimeout(() => {
      void fetchArchive(activeProvider, searchQuery, 1, false);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [activeProvider, searchQuery, fetchArchive]);

  // Auto-load a secondary live Archive.org shelf when browsing Films or Séries tabs
  useEffect(() => {
    if (activeProvider !== 'cinebox') return;
    if (activeSection !== 'movies' && activeSection !== 'series') return;
    if (tabArchiveCache[activeSection]) {
      setTabArchiveError(null);
      return;
    }

    let cancelled = false;
    setTabArchiveLoading(true);
    setTabArchiveError(null);

    const providerKey = activeSection === 'movies' ? 'archive_movies' : 'archive_series';
    searchArchiveCatalog({ provider: providerKey, page: 1, rows: 10 })
      .then((res) => {
        if (cancelled) return;
        setTabArchiveCache((prev) => ({ ...prev, [activeSection]: res.items }));
      })
      .catch((err) => {
        if (cancelled) return;
        setTabArchiveError(
          err instanceof Error
            ? err.message
            : 'Le catalogue Internet Archive met trop de temps à répondre.'
        );
      })
      .finally(() => {
        if (!cancelled) setTabArchiveLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeProvider, activeSection, tabArchiveCache]);

  const tabArchiveItems = useMemo(
    () =>
      activeSection === 'movies' || activeSection === 'series'
        ? tabArchiveCache[activeSection] ?? []
        : [],
    [activeSection, tabArchiveCache]
  );

  const localItems = useMemo(() => [...customItems, ...CURATED_CATALOG], [customItems]);

  const allKnownItems = useMemo(
    () => [...localItems, ...archiveItems, ...tabArchiveItems],
    [localItems, archiveItems, tabArchiveItems]
  );

  const heroSlides = useMemo(
    () =>
      CURATED_CATALOG.filter((m) =>
        ['tears-of-steel', 'sintel', 'spring', 'cosmos-laundromat'].includes(m.id)
      ),
    []
  );
  const heroItem = heroSlides[heroIndex % heroSlides.length] || CURATED_CATALOG[0];

  useEffect(() => {
    if (activeSection !== 'home') return;
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [activeSection, heroSlides.length]);

  const continueWatchingItems = useMemo(() => {
    return Object.values(progressMap)
      .filter((rec) => !rec.completed && rec.positionSec > 5)
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .map((rec) => allKnownItems.find((m) => m.id === rec.mediaId))
      .filter((m): m is MediaItem => Boolean(m));
  }, [allKnownItems, progressMap]);

  const sourcePool = activeProvider === 'cinebox' ? localItems : archiveItems;

  const filteredItems = useMemo(() => {
    if (activeSection === 'watchlist') {
      return allKnownItems.filter((item) => watchlistIds.includes(item.id));
    }

    const q = searchQuery.trim().toLowerCase();
    return sourcePool.filter((item) => {
      if (activeProvider === 'cinebox') {
        if (activeSection === 'movies' && item.type !== 'movie') return false;
        if (activeSection === 'series' && item.type !== 'series') return false;
        if (activeSection === 'anime' && item.type !== 'anime') return false;
      }
      if (versionFilter !== 'ALL' && !item.versions.includes(versionFilter)) return false;
      if (activeProvider === 'cinebox' && genreFilter !== 'Tous' && item.genre !== genreFilter) {
        return false;
      }
      if (q && activeProvider === 'cinebox') {
        const hay = `${item.title} ${item.genre} ${item.director} ${item.synopsis}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeProvider,
    activeSection,
    allKnownItems,
    genreFilter,
    searchQuery,
    sourcePool,
    versionFilter,
    watchlistIds,
  ]);

  const moviesShelf = useMemo(
    () => filteredItems.filter((item) => item.type === 'movie'),
    [filteredItems]
  );
  const seriesShelf = useMemo(
    () => filteredItems.filter((item) => item.type === 'series'),
    [filteredItems]
  );
  const animeShelf = useMemo(
    () => filteredItems.filter((item) => item.type === 'anime'),
    [filteredItems]
  );

  const handleSignIn = async () => {
    setAuthMessage(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      setAuthMessage('Connexion annulée ou fenêtre bloquée. Réessayez.');
      console.error(error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (error) {
      console.error(error);
    }
  };

  const handleSaveProgress = useCallback(
    (payload: Parameters<typeof saveProgress>[0]) => {
      void saveProgress(payload);
    },
    [saveProgress]
  );

  const handleClosePlayer = useCallback(() => {
    setPlayerState(null);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedItem(null);
  }, []);

  const openPlayer = useCallback(
    (
      item: MediaItem,
      preferredVersion?: LanguageVersion,
      episodeId?: string,
      sourceId?: string
    ) => {
      const existing = progressMap[item.id];
      const resolvedVersion: LanguageVersion =
        preferredVersion && item.versions.includes(preferredVersion)
          ? preferredVersion
          : existing?.version && item.versions.includes(existing.version)
          ? existing.version
          : item.versions[0] || 'VO';

      const startSec =
        existing &&
        !existing.completed &&
        (!episodeId || !existing.episodeId || existing.episodeId === episodeId)
          ? existing.positionSec
          : 0;

      setSelectedItem(null);
      setPlayerState({
        item,
        version: resolvedVersion,
        episodeId: episodeId || item.episodes?.[0]?.id,
        sourceId,
        startSec,
      });
    },
    [progressMap]
  );

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    if (section === 'movies') setActiveProvider('cinebox');
    else if (section === 'series') setActiveProvider('cinebox');
    else if (section === 'anime') setActiveProvider('cinebox');
    else if (section === 'home') setActiveProvider('cinebox');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProvider = (provider: ProviderId) => {
    setActiveProvider(provider);
    setGenreFilter('Tous');
    if (activeSection === 'watchlist') setActiveSection('home');
  };

  const activeProviderMeta = ARCHIVE_PROVIDER_OPTIONS.find((p) => p.id === activeProvider);
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    versionFilter !== 'ALL' ||
    genreFilter !== 'Tous' ||
    activeProvider !== 'cinebox';

  const heroInWatchlist = watchlistIds.includes(heroItem.id);

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F4F4F5]">
      <Header
        activeSection={activeSection}
        onNavigate={handleNavigate}
        user={user}
        authReady={authReady}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        scrolled={scrolled}
      />

      {authMessage && (
        <div className="fixed top-20 right-5 z-50 flex items-center gap-3 rounded-lg border border-zinc-800 bg-[#141418] px-4 py-2.5 text-xs text-zinc-200 shadow-xl">
          <span>{authMessage}</span>
          <button
            type="button"
            onClick={() => setAuthMessage(null)}
            className="cursor-pointer text-zinc-400 hover:text-white"
            aria-label="Fermer la notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <main>
        {activeSection === 'add' ? (
          <AddMediaView
            user={user}
            onSignIn={() => void handleSignIn()}
            onAdd={async (input) => {
              await addCustomMedia(input);
            }}
            onCancel={() => handleNavigate('home')}
          />
        ) : activeSection === 'anime' ? (
          <AnimeBrowserView
            playableAnimes={allKnownItems.filter((item) => item.type === 'anime')}
            customItems={customItems}
            progressMap={progressMap}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
            onAddSource={async (input) => {
              await addCustomMedia(input);
            }}
            onSelectPlayable={setSelectedItem}
            onQuickPlayPlayable={(m, v) => openPlayer(m, v)}
          />
        ) : (
          <>
            {/* Widescreen Featured Hero Carousel (Home default) */}
            {activeSection === 'home' && !hasActiveFilters && (
              <section className="relative flex min-h-[76vh] w-full items-end overflow-hidden pt-20 pb-14 md:min-h-[80vh] md:pb-20">
                <img
                  key={heroItem.id}
                  src={heroItem.backdropUrl}
                  alt={`Scène de ${heroItem.title}`}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A0A0C] via-[#0A0A0C]/75 to-transparent" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-transparent to-[#0A0A0C]/45" />

                <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 md:px-10">
                  <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
                    <div className="max-w-2xl space-y-5">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium tracking-wide text-zinc-300">
                        <span>À la une</span>
                        <span aria-hidden="true">·</span>
                        <span>{heroItem.type === 'anime' ? 'Animé' : heroItem.type === 'series' ? 'Série' : 'Film'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{heroItem.year}</span>
                        <span aria-hidden="true">·</span>
                        <span>{heroItem.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatMinutes(heroItem.durationMin)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-white">{heroItem.versions.join(' / ')}</span>
                      </div>

                      <h1
                        className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl"
                        style={{ textWrap: 'balance' }}
                      >
                        {heroItem.title}
                      </h1>

                      <p className="max-w-xl text-[15px] leading-relaxed text-zinc-200/90 md:text-base">
                        {heroItem.synopsis}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => openPlayer(heroItem)}
                          className="flex cursor-pointer items-center gap-2 rounded-md bg-[#E11D48] px-6 py-3 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#BE123C]"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          <span>Regarder en HD</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedItem(heroItem)}
                          className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-600/80 bg-zinc-900/60 px-5 py-3 text-sm font-medium whitespace-nowrap text-zinc-100 backdrop-blur-sm transition-colors hover:border-zinc-400 hover:bg-zinc-800/80"
                        >
                          <Info className="h-4 w-4" />
                          <span>Plus d’infos</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void toggleWatchlist(heroItem)}
                          className="flex cursor-pointer items-center gap-2 rounded-md px-4 py-3 text-sm font-medium whitespace-nowrap text-zinc-200 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          {heroInWatchlist ? (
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
                      </div>
                    </div>

                    {/* Subtle carousel controls */}
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        {heroSlides.map((slide, idx) => (
                          <button
                            key={slide.id}
                            type="button"
                            aria-label={`Afficher ${slide.title}`}
                            onClick={() => setHeroIndex(idx)}
                            className={`h-1 cursor-pointer rounded-full transition-all duration-200 ${
                              idx === heroIndex % heroSlides.length
                                ? 'w-7 bg-[#E11D48]'
                                : 'w-3 bg-zinc-500/70 hover:bg-zinc-300'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Précédent"
                          onClick={() =>
                            setHeroIndex((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                          }
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-zinc-700/80 bg-zinc-900/70 text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Suivant"
                          onClick={() => setHeroIndex((prev) => (prev + 1) % heroSlides.length)}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-zinc-700/80 bg-zinc-900/70 text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Main catalog container */}
            <div
              className={`mx-auto max-w-[1440px] space-y-10 px-5 pb-20 md:px-10 ${
                activeSection === 'home' && !hasActiveFilters ? 'pt-6' : 'pt-28'
              }`}
            >
              {/* Section Heading for dedicated tabs */}
              {activeSection !== 'home' && (
                <div className="space-y-1">
                  <h1 className="font-display text-3xl font-bold tracking-tight text-white">
                    {activeSection === 'movies'
                      ? 'Films complets'
                      : activeSection === 'series'
                      ? 'Séries & Anthologies'
                      : 'Ma liste'}
                  </h1>
                  <p className="text-sm text-zinc-400">
                    {activeSection === 'watchlist'
                      ? user
                        ? 'Synchronisée avec votre compte Google.'
                        : 'Sauvegardée localement sur cet appareil.'
                      : 'Utilisez les fournisseurs ci-dessous pour parcourir les films, séries et animés complets.'}
                  </p>
                </div>
              )}

              {/* Provider Switcher + Utility Actions */}
              {activeSection !== 'watchlist' && (
                <div className="space-y-3 border-b border-zinc-800/80 pb-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="cinema-scroll flex items-center gap-1.5 overflow-x-auto rounded-md border border-zinc-800 bg-[#141418] p-1">
                      {ARCHIVE_PROVIDER_OPTIONS.map((prov) => {
                        const active = activeProvider === prov.id;
                        return (
                          <button
                            key={prov.id}
                            type="button"
                            onClick={() => handleSelectProvider(prov.id)}
                            className={`shrink-0 cursor-pointer rounded px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                              active
                                ? 'bg-[#E11D48] text-white'
                                : 'text-zinc-400 hover:text-zinc-100'
                            }`}
                          >
                            {prov.shortLabel}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setProvidersOpen(true)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-zinc-200 transition-colors hover:border-zinc-600 hover:text-white"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Plateformes VF/VO</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavigate('add')}
                        className="flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-zinc-200 transition-colors hover:border-zinc-600 hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Ajouter / M3U</span>
                      </button>
                    </div>
                  </div>

                  {activeProviderMeta && (
                    <p className="text-xs text-zinc-500">
                      {activeProviderMeta.description}
                      {activeProvider !== 'cinebox' && archiveNumFound > 0
                        ? ` · ${archiveNumFound.toLocaleString('fr-FR')} titres trouvés`
                        : ''}
                    </p>
                  )}
                </div>
              )}

              {/* Search + VF/VO/VOSTFR + Genre toolbar */}
              <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="relative w-full md:max-w-md">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        activeProvider === 'cinebox'
                          ? 'Rechercher un film, une série, un animé…'
                          : 'Rechercher en direct sur Internet Archive…'
                      }
                      className="w-full rounded-md border border-zinc-800 bg-[#141418] py-2 pr-9 pl-10 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:border-zinc-600 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Effacer la recherche"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-zinc-500 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div
                    role="group"
                    aria-label="Filtrer par version audio"
                    className="flex items-center gap-1 self-start rounded-md border border-zinc-800 bg-[#141418] p-1"
                  >
                    {(['ALL', 'VF', 'VO', 'VOSTFR'] as VersionFilter[]).map((opt) => {
                      const active = versionFilter === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setVersionFilter(opt)}
                          className={`cursor-pointer rounded px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                            active ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {opt === 'ALL' ? 'Toutes' : opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeProvider === 'cinebox' && (
                  <div className="cinema-scroll flex items-center gap-2 overflow-x-auto pb-1">
                    {ALL_GENRES.map((genre) => {
                      const active = genreFilter === genre;
                      return (
                        <button
                          key={genre}
                          type="button"
                          onClick={() => setGenreFilter(genre)}
                          className={`shrink-0 cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-[#E11D48] text-white'
                              : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                          }`}
                        >
                          {genre}
                        </button>
                      );
                    })}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setVersionFilter('ALL');
                          setGenreFilter('Tous');
                          setActiveProvider('cinebox');
                        }}
                        className="ml-2 shrink-0 cursor-pointer text-xs font-medium whitespace-nowrap text-zinc-400 underline underline-offset-4 hover:text-white"
                      >
                        Réinitialiser
                      </button>
                    )}
                  </div>
                )}
              </div>

              {loadingData && (
                <p className="text-xs text-zinc-500">Synchronisation de votre compte…</p>
              )}

              {/* Live Archive.org error state */}
              {activeProvider !== 'cinebox' && archiveError && (
                <div className="rounded-xl border border-red-900/60 bg-red-950/25 p-6 text-center">
                  <p className="text-sm text-red-200">{archiveError}</p>
                  <button
                    type="button"
                    onClick={() => void fetchArchive(activeProvider, searchQuery, 1, false)}
                    className="mt-4 cursor-pointer rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
                  >
                    Réessayer
                  </button>
                </div>
              )}

              {/* Continue Watching Shelf */}
              {activeSection === 'home' &&
                !hasActiveFilters &&
                continueWatchingItems.length > 0 && (
                  <section className="space-y-4">
                    <h2 className="font-display text-xl font-semibold tracking-tight text-white">
                      Reprendre la lecture
                    </h2>
                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {continueWatchingItems.map((item) => (
                        <MediaCard
                          key={`resume-${item.id}`}
                          item={item}
                          progress={progressMap[item.id]}
                          onSelect={setSelectedItem}
                          onQuickPlay={(m) => openPlayer(m)}
                        />
                      ))}
                    </div>
                  </section>
                )}

              {/* Live provider loading skeleton */}
              {activeProvider !== 'cinebox' && archiveLoading && archiveItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-24 text-zinc-400">
                  <Loader2 className="h-7 w-7 animate-spin text-[#E11D48]" />
                  <p className="text-sm">Chargement du catalogue complet depuis Internet Archive…</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800/70 bg-[#111115] px-6 py-20 text-center">
                  <p className="font-display text-lg font-semibold text-zinc-100">
                    {activeSection === 'watchlist'
                      ? 'Votre liste est encore vide'
                      : 'Aucun titre ne correspond à ces filtres'}
                  </p>
                  <p className="mt-1.5 max-w-md text-sm text-zinc-400">
                    {activeSection === 'watchlist'
                      ? 'Ajoutez vos films, séries et animés favoris pour les retrouver instantanément ici.'
                      : 'Essayez un autre mot-clé, changez de fournisseur ou consultez les plateformes officielles VF/VO.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setVersionFilter('ALL');
                        setGenreFilter('Tous');
                        setActiveProvider('cinebox');
                        if (activeSection === 'watchlist') setActiveSection('home');
                      }}
                      className="cursor-pointer rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white"
                    >
                      Tout afficher
                    </button>
                    <button
                      type="button"
                      onClick={() => setProvidersOpen(true)}
                      className="cursor-pointer rounded-md border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-900"
                    >
                      Voir les plateformes VF/VO
                    </button>
                  </div>
                </div>
              ) : activeSection === 'home' && !hasActiveFilters ? (
                <div className="space-y-14">
                  {customItems.length > 0 && (
                    <section className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <h2 className="font-display text-xl font-semibold tracking-tight text-white">
                          Ma bibliothèque personnelle
                        </h2>
                        <button
                          type="button"
                          onClick={() => handleNavigate('add')}
                          className="cursor-pointer text-xs font-medium text-zinc-400 hover:text-white"
                        >
                          Ajouter / M3U
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {customItems.map((item) => (
                          <MediaCard
                            key={item.id}
                            item={item}
                            progress={progressMap[item.id]}
                            onSelect={setSelectedItem}
                            onQuickPlay={(m) => openPlayer(m)}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {moviesShelf.length > 0 && (
                    <section className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <h2 className="font-display text-xl font-semibold tracking-tight text-white">
                          Films complets
                        </h2>
                        <button
                          type="button"
                          onClick={() => handleSelectProvider('archive_movies')}
                          className="cursor-pointer text-xs font-medium text-zinc-400 hover:text-white"
                        >
                          Explorer tout Archive.org
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {moviesShelf.map((item) => (
                          <MediaCard
                            key={item.id}
                            item={item}
                            progress={progressMap[item.id]}
                            onSelect={setSelectedItem}
                            onQuickPlay={(m) => openPlayer(m)}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {animeShelf.length > 0 && (
                    <section className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <h2 className="font-display text-xl font-semibold tracking-tight text-white">
                          Mangas & Films d’animation
                        </h2>
                        <button
                          type="button"
                          onClick={() => handleNavigate('anime')}
                          className="cursor-pointer text-xs font-medium text-zinc-400 hover:text-white"
                        >
                          Explorer tous les mangas
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {animeShelf.map((item) => (
                          <MediaCard
                            key={item.id}
                            item={item}
                            progress={progressMap[item.id]}
                            onSelect={setSelectedItem}
                            onQuickPlay={(m) => openPlayer(m)}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {seriesShelf.length > 0 && (
                    <section className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <h2 className="font-display text-xl font-semibold tracking-tight text-white">
                          Séries & Anthologies
                        </h2>
                        <button
                          type="button"
                          onClick={() => handleSelectProvider('archive_series')}
                          className="cursor-pointer text-xs font-medium text-zinc-400 hover:text-white"
                        >
                          Plus de séries classiques
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {seriesShelf.map((item) => (
                          <MediaCard
                            key={item.id}
                            item={item}
                            progress={progressMap[item.id]}
                            onSelect={setSelectedItem}
                            onQuickPlay={(m) => openPlayer(m)}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              ) : (
                <section className="space-y-6">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-xs text-zinc-500 tabular-nums">
                      {filteredItems.length} {filteredItems.length > 1 ? 'titres affichés' : 'titre affiché'}
                    </p>
                    {activeProvider !== 'cinebox' && archiveLoading && (
                      <span className="flex items-center gap-2 text-xs text-zinc-400">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Actualisation…
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {filteredItems.map((item) => (
                      <MediaCard
                        key={item.id}
                        item={item}
                        progress={progressMap[item.id]}
                        onSelect={setSelectedItem}
                        onQuickPlay={(m) => openPlayer(m)}
                      />
                    ))}
                  </div>

                  {activeProvider !== 'cinebox' && archiveItems.length < archiveNumFound && (
                    <div className="flex justify-center pt-4">
                      <button
                        type="button"
                        disabled={archiveLoading}
                        onClick={() =>
                          void fetchArchive(activeProvider, searchQuery, archivePage + 1, true)
                        }
                        className="cursor-pointer rounded-md border border-zinc-700 bg-[#141418] px-6 py-2.5 text-xs font-semibold text-zinc-100 transition-colors hover:border-zinc-500 hover:bg-zinc-900 disabled:opacity-50"
                      >
                        {archiveLoading ? 'Chargement…' : 'Charger plus de titres'}
                      </button>
                    </div>
                  )}

                  {/* Auto-loaded live Internet Archive shelf inside Films & Séries tabs */}
                  {activeProvider === 'cinebox' &&
                    (activeSection === 'movies' || activeSection === 'series') &&
                    searchQuery.trim().length === 0 && (
                      <div className="space-y-5 border-t border-zinc-800/80 pt-10">
                        <div className="flex flex-wrap items-baseline justify-between gap-4">
                          <div className="space-y-0.5">
                            <h2 className="font-display text-xl font-semibold tracking-tight text-white">
                              {activeSection === 'movies'
                                ? 'Plus de longs-métrages complets (Archive.org)'
                                : 'Plus de séries classiques (Archive.org)'}
                            </h2>
                            <p className="text-xs text-zinc-400">
                              Chargés en direct en lecture et téléchargement libre.
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            {activeSection === 'movies' && (
                              <button
                                type="button"
                                onClick={() => handleSelectProvider('archive_movies_fr')}
                                className="cursor-pointer text-xs font-medium text-[#FB7185] hover:text-white"
                              >
                                Voir le cinéma VF
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleSelectProvider(
                                  activeSection === 'movies' ? 'archive_movies' : 'archive_series'
                                )
                              }
                              className="cursor-pointer text-xs font-medium text-zinc-400 hover:text-white"
                            >
                              Tout explorer
                            </button>
                          </div>
                        </div>

                        {tabArchiveLoading && tabArchiveItems.length === 0 ? (
                          <div className="flex items-center gap-3 py-10 text-xs text-zinc-400">
                            <Loader2 className="h-4 w-4 animate-spin text-[#E11D48]" />
                            <span>Chargement de la sélection Internet Archive…</span>
                          </div>
                        ) : tabArchiveError && tabArchiveItems.length === 0 ? (
                          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-[#141418] px-4 py-3 text-xs text-zinc-300">
                            <span>{tabArchiveError}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const key = activeSection;
                                setTabArchiveCache((prev) => {
                                  const next = { ...prev };
                                  delete next[key];
                                  return next;
                                });
                              }}
                              className="cursor-pointer font-semibold text-white underline underline-offset-4"
                            >
                              Réessayer
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                            {tabArchiveItems.map((item) => (
                              <MediaCard
                                key={`tab-ia-${item.id}`}
                                item={item}
                                progress={progressMap[item.id]}
                                onSelect={setSelectedItem}
                                onQuickPlay={(m) => openPlayer(m)}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                </section>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-zinc-800/70 bg-[#0A0A0C]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between md:px-10">
          <div className="space-y-1">
            <p className="font-display text-sm font-semibold text-zinc-200">cabrinomovie</p>
            <p>
              Streaming et téléchargement légal (Internet Archive, Blender Foundation, flux HLS),
              guide complet des mangas et annuaire officiel VF / VOSTFR.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('anime')}
              className="cursor-pointer whitespace-nowrap hover:text-zinc-200"
            >
              Mangas
            </button>
            <button
              type="button"
              onClick={() => setProvidersOpen(true)}
              className="cursor-pointer whitespace-nowrap hover:text-zinc-200"
            >
              Plateformes VF/VO
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('add')}
              className="cursor-pointer whitespace-nowrap hover:text-zinc-200"
            >
              Ajouter / M3U
            </button>
          </div>
        </div>
      </footer>

      {providersOpen && (
        <ProvidersModal
          onClose={() => setProvidersOpen(false)}
          onOpenAdd={() => handleNavigate('add')}
        />
      )}

      {selectedItem && (
        <DetailModal
          item={selectedItem}
          inWatchlist={watchlistIds.includes(selectedItem.id)}
          progress={progressMap[selectedItem.id]}
          onClose={handleCloseDetail}
          onToggleWatchlist={(m) => void toggleWatchlist(m)}
          onPlay={(m, v, epId, srcId) => openPlayer(m, v, epId, srcId)}
          onDeleteCustom={(id) => void deleteCustomMedia(id)}
        />
      )}

      {playerState && (
        <VideoPlayerModal
          item={playerState.item}
          initialEpisodeId={playerState.episodeId}
          initialSourceId={playerState.sourceId}
          initialVersion={playerState.version}
          initialPositionSec={playerState.startSec}
          onClose={handleClosePlayer}
          onSaveProgress={handleSaveProgress}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StreamingApp />
    </ErrorBoundary>
  );
}
