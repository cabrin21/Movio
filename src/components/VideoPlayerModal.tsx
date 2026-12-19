import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ChevronLeft,
  Download,
  Languages,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Server,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { resolveArchiveStreams } from '../lib/archiveApi';
import type {
  Episode,
  LanguageVersion,
  MediaItem,
  StreamSource,
  SubtitleLang,
} from '../types/media';
import { createVttBlobUrl, formatDuration } from '../lib/subtitles';

interface VideoPlayerModalProps {
  item: MediaItem;
  initialEpisodeId?: string;
  initialSourceId?: string;
  initialVersion?: LanguageVersion;
  initialSubtitle?: SubtitleLang;
  initialPositionSec?: number;
  onClose: () => void;
  onSaveProgress: (payload: {
    mediaId: string;
    episodeId?: string;
    positionSec: number;
    durationSec: number;
    version: LanguageVersion;
    subtitle: SubtitleLang;
    completed: boolean;
  }) => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function VideoPlayerModal({
  item,
  initialEpisodeId,
  initialSourceId,
  initialVersion,
  initialSubtitle,
  initialPositionSec = 0,
  onClose,
  onSaveProgress,
}: VideoPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastSavedAtRef = useRef<number>(0);
  const pendingSeekRef = useRef<number | null>(initialPositionSec > 3 ? initialPositionSec : null);
  const failedSourceIdsRef = useRef<Set<string>>(new Set());
  const fallbackTimerRef = useRef<number | null>(null);

  const [episodes, setEpisodes] = useState<Episode[]>(item.episodes ?? []);
  const [serverSources, setServerSources] = useState<StreamSource[]>(item.sources ?? []);
  const [activeEpisodeId, setActiveEpisodeId] = useState<string | undefined>(
    initialEpisodeId || item.episodes?.[0]?.id
  );
  const [activeSourceId, setActiveSourceId] = useState<string | undefined>(
    initialSourceId || item.sources?.[0]?.id
  );
  const [resolvingArchive, setResolvingArchive] = useState<boolean>(
    Boolean(item.archiveId && (!item.sources || item.sources.length === 0))
  );

  // If opened straight from Quick Play on an Archive.org item, fetch its real direct MP4 streams
  useEffect(() => {
    if (!item.archiveId || (item.sources && item.sources.length > 0)) return;
    let cancelled = false;
    setResolvingArchive(true);

    resolveArchiveStreams(item.archiveId)
      .then((res) => {
        if (cancelled) return;
        setServerSources(res.sources);
        setActiveSourceId(res.sources[0]?.id);
        if (res.episodes.length > 0) {
          setEpisodes(res.episodes);
          setActiveEpisodeId((prev) => prev || res.episodes[0].id);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les flux vidéo depuis Internet Archive.'
        );
      })
      .finally(() => {
        if (!cancelled) setResolvingArchive(false);
      });

    return () => {
      cancelled = true;
    };
  }, [item.archiveId, item.sources]);

  const activeEpisode: Episode | undefined = useMemo(
    () => episodes.find((ep) => ep.id === activeEpisodeId) || episodes[0],
    [episodes, activeEpisodeId]
  );

  const [version, setVersion] = useState<LanguageVersion>(() => {
    if (initialVersion && item.versions.includes(initialVersion)) return initialVersion;
    return item.versions[0] || 'VO';
  });

  const [subtitle, setSubtitle] = useState<SubtitleLang>(() => {
    if (initialSubtitle) return initialSubtitle;
    const activeVer = initialVersion || item.versions[0] || 'VO';
    return activeVer === 'VF' ? 'off' : 'fr';
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [openMenu, setOpenMenu] = useState<'server' | 'version' | 'sub' | 'speed' | 'episodes' | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  useEffect(() => {
    failedSourceIdsRef.current = new Set();
    setFallbackNotice(null);
  }, [item.id, activeEpisodeId]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
    };
  }, []);

  const activeSourceUrl = useMemo(() => {
    // Prioritize explicitly selected episode
    if (activeEpisode && episodes.length > 0 && activeEpisodeId) {
      if (version === 'VF' && activeEpisode.streamUrlVf) return activeEpisode.streamUrlVf;
      if (activeEpisode.streamUrlVo) return activeEpisode.streamUrlVo;
    }
    // Check explicitly selected multi-server source
    const pickedServer = serverSources.find((s) => s.id === activeSourceId);
    if (pickedServer) return pickedServer.url;

    // Fallback to item's VF/VO stream
    if (version === 'VF' && item.streamUrlVf) return item.streamUrlVf;
    return item.streamUrlVo;
  }, [activeEpisode, activeEpisodeId, activeSourceId, episodes.length, item, serverSources, version]);

  const activeServerLabel = useMemo(() => {
    const picked = serverSources.find((s) => s.id === activeSourceId);
    return picked?.serverName || item.providerName || 'Serveur 1';
  }, [activeSourceId, item.providerName, serverSources]);

  const activeCues = activeEpisode?.cues || item.cues;

  const subtitleUrls = useMemo(() => {
    if (!activeCues || activeCues.length === 0) {
      return { fr: item.subtitleFrUrl || '', en: '' };
    }
    return {
      fr: createVttBlobUrl(activeCues, 'fr'),
      en: createVttBlobUrl(activeCues, 'en'),
    };
  }, [activeCues, item.subtitleFrUrl]);

  useEffect(() => {
    return () => {
      if (subtitleUrls.fr.startsWith('blob:')) URL.revokeObjectURL(subtitleUrls.fr);
      if (subtitleUrls.en.startsWith('blob:')) URL.revokeObjectURL(subtitleUrls.en);
    };
  }, [subtitleUrls]);

  const persistProgress = useCallback(
    (force = false) => {
      const video = videoRef.current;
      if (!video) return;
      const now = Date.now();
      if (!force && now - lastSavedAtRef.current < 10000) return;
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      const pos = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      if (dur <= 0 || pos < 2) return;
      lastSavedAtRef.current = now;
      onSaveProgress({
        mediaId: item.id,
        episodeId: activeEpisode?.id,
        positionSec: pos,
        durationSec: dur,
        version,
        subtitle,
        completed: dur > 0 && pos / dur >= 0.94,
      });
    },
    [activeEpisode?.id, item.id, onSaveProgress, subtitle, version]
  );

  // Ref prevents unmount cleanup from firing on re-renders
  const persistProgressRef = useRef(persistProgress);
  persistProgressRef.current = persistProgress;

  const tryFallbackServer = useCallback(
    (failedUrl?: string): boolean => {
      if (serverSources.length <= 1) return false;
      if (activeEpisode && episodes.length > 0 && activeEpisodeId) return false;

      if (activeSourceId) failedSourceIdsRef.current.add(activeSourceId);
      if (failedUrl) {
        serverSources.forEach((src) => {
          if (src.url === failedUrl) failedSourceIdsRef.current.add(src.id);
        });
      }

      const untried = serverSources.filter((src) => !failedSourceIdsRef.current.has(src.id));
      if (untried.length === 0) return false;

      // Prefer lighter/eco mirror on slow or unstable networks
      const preferred =
        untried.find(
          (src) =>
            src.quality === 'SD' ||
            src.url.toLowerCase().includes('_512kb') ||
            src.serverName.toLowerCase().includes('rapide') ||
            src.serverName.toLowerCase().includes('miroir')
        ) || untried[0];

      const video = videoRef.current;
      if (video && Number.isFinite(video.currentTime) && video.currentTime > 1) {
        pendingSeekRef.current = video.currentTime;
      }

      setLoadError(null);
      setIsBuffering(true);
      setActiveSourceId(preferred.id);
      setFallbackNotice('Bascule automatique sur le serveur miroir rapide…');
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = window.setTimeout(() => setFallbackNotice(null), 4500);
      return true;
    },
    [activeEpisode, activeEpisodeId, activeSourceId, episodes.length, serverSources]
  );

  const tryFallbackServerRef = useRef(tryFallbackServer);
  tryFallbackServerRef.current = tryFallbackServer;

  // Attach MP4 or adaptive HLS stream via hls.js
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSourceUrl || resolvingArchive) return;

    let cancelled = false;
    setLoadError(null);
    setIsBuffering(true);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHlsSource = activeSourceUrl.toLowerCase().includes('.m3u8');

    const startPlayback = () => {
      if (cancelled || !video.isConnected) return;
      if (pendingSeekRef.current !== null && video.duration > pendingSeekRef.current) {
        video.currentTime = pendingSeekRef.current;
        pendingSeekRef.current = null;
      }
      video.playbackRate = speed;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (!cancelled) setIsPlaying(true);
          })
          .catch(() => {
            if (!cancelled) setIsPlaying(false);
          });
      }
    };

    if (isHlsSource && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(activeSourceUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        startPlayback();
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (cancelled) return;
        if (data.fatal) {
          if (tryFallbackServerRef.current(activeSourceUrl)) return;
          setLoadError(
            'Impossible de charger ce flux HLS. Essayez un autre serveur dans le menu Serveur.'
          );
          setIsBuffering(false);
        }
      });
    } else {
      video.src = activeSourceUrl;
      video.load();
      video.onloadedmetadata = () => {
        startPlayback();
      };
    }

    return () => {
      cancelled = true;
      video.onloadedmetadata = null;
      if (!video.paused) {
        video.pause();
      }
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSourceUrl, resolvingArchive]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const applyTracks = () => {
      for (let i = 0; i < video.textTracks.length; i += 1) {
        const track = video.textTracks[i];
        if (subtitle === 'off') {
          track.mode = 'disabled';
        } else if (track.language === subtitle) {
          track.mode = 'showing';
        } else {
          track.mode = 'disabled';
        }
      }
    };
    applyTracks();
    const timer = window.setTimeout(applyTracks, 250);
    return () => window.clearTimeout(timer);
  }, [subtitle, subtitleUrls, activeSourceUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.volume = volume;
      video.muted = muted;
    }
  }, [volume, muted]);

  const scheduleHideControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (!openMenu) {
      hideTimerRef.current = window.setTimeout(() => {
        if (videoRef.current && !videoRef.current.paused) {
          setControlsVisible(false);
        }
      }, 3200);
    }
  }, [openMenu]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    return () => {
      persistProgressRef.current(true);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.isConnected) return;
    if (video.paused) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setIsPlaying(false);
        });
      }
    } else {
      video.pause();
      persistProgress(true);
    }
    scheduleHideControls();
  }, [persistProgress, scheduleHideControls]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video) return;
      const target = Math.max(0, Math.min(video.duration || 0, video.currentTime + delta));
      video.currentTime = target;
      setCurrentTime(target);
      scheduleHideControls();
    },
    [scheduleHideControls]
  );

  const toggleFullscreen = useCallback(async () => {
    const node = containerRef.current;
    if (!node) return;
    try {
      if (!document.fullscreenElement) {
        await node.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore fullscreen restrictions
    }
  }, []);

  const togglePip = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // ignore PiP restrictions
    }
  }, []);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (openMenu) {
          setOpenMenu(null);
        } else {
          persistProgressRef.current(true);
          onClose();
        }
      } else if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => !prev);
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, openMenu, seekBy, toggleFullscreen, togglePlay]);

  const handleVersionChange = (nextVersion: LanguageVersion) => {
    const video = videoRef.current;
    if (video && Number.isFinite(video.currentTime)) {
      pendingSeekRef.current = video.currentTime;
    }
    setVersion(nextVersion);
    if (nextVersion === 'VOSTFR' && subtitle === 'off') {
      setSubtitle('fr');
    }
    setOpenMenu(null);
  };

  const handleSelectServer = (srcId: string) => {
    const video = videoRef.current;
    if (video && Number.isFinite(video.currentTime)) {
      pendingSeekRef.current = video.currentTime;
    }
    failedSourceIdsRef.current.delete(srcId);
    setLoadError(null);
    setFallbackNotice(null);
    setActiveSourceId(srcId);
    setOpenMenu(null);
  };

  const handleSelectEpisode = (epId: string) => {
    persistProgress(true);
    pendingSeekRef.current = 0;
    setActiveEpisodeId(epId);
    setOpenMenu(null);
  };

  const nextEpisodeIndex = episodes.findIndex((e) => e.id === activeEpisode?.id) + 1;
  const hasNextEpisode = episodes.length > 0 && nextEpisodeIndex < episodes.length;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onClick={() => {
        if (openMenu) setOpenMenu(null);
      }}
      className="fixed inset-0 z-50 flex flex-col bg-black select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Lecteur vidéo : ${item.title}`}
    >
      {/* Top gradient bar */}
      <div
        className={`absolute top-0 right-0 left-0 z-30 flex items-center justify-between gap-4 bg-gradient-to-b from-black/90 via-black/45 to-transparent px-5 py-4 transition-opacity duration-200 md:px-8 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => {
              persistProgress(true);
              onClose();
            }}
            aria-label="Retour au catalogue"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-zinc-900/70 text-zinc-100 transition-colors hover:bg-zinc-800"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display truncate text-base font-semibold tracking-tight text-white md:text-lg">
              {item.title}
            </h2>
            <p className="truncate text-xs text-zinc-300">
              {activeEpisode
                ? `S${activeEpisode.season} · Ép. ${activeEpisode.number} · ${activeEpisode.title}`
                : `${item.year} · ${item.genre} · ${activeServerLabel}`}
              {' · '}
              {version}
              {subtitle !== 'off' ? ` · ST ${subtitle.toUpperCase()}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            persistProgress(true);
            onClose();
          }}
          aria-label="Fermer le lecteur"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-zinc-900/70 text-zinc-100 transition-colors hover:bg-zinc-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Video canvas */}
      <div className="relative flex flex-1 items-center justify-center bg-black">
        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          playsInline
          onClick={togglePlay}
          onPlay={() => {
            setIsPlaying(true);
            setIsBuffering(false);
          }}
          onPause={() => {
            setIsPlaying(false);
            persistProgress(true);
          }}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => {
            setIsBuffering(false);
            if (fallbackNotice) {
              if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
              fallbackTimerRef.current = window.setTimeout(() => setFallbackNotice(null), 2500);
            }
          }}
          onCanPlay={() => setIsBuffering(false)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            setCurrentTime(v.currentTime);
            if (v.buffered.length > 0) {
              setBufferedEnd(v.buffered.end(v.buffered.length - 1));
            }
            persistProgress(false);
          }}
          onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
          onEnded={() => {
            setIsPlaying(false);
            persistProgress(true);
            if (hasNextEpisode) {
              handleSelectEpisode(episodes[nextEpisodeIndex].id);
            }
          }}
          onError={() => {
            if (resolvingArchive) return;
            if (tryFallbackServerRef.current(activeSourceUrl)) return;
            setIsBuffering(false);
            setLoadError(
              'Le flux vidéo de ce serveur est indisponible. Essayez un autre serveur ou vérifiez la source.'
            );
          }}
        >
          {subtitleUrls.fr && (
            <track
              key={`fr-${subtitleUrls.fr}`}
              kind="subtitles"
              label="Français"
              srcLang="fr"
              src={subtitleUrls.fr}
              default={subtitle === 'fr'}
            />
          )}
          {subtitleUrls.en && (
            <track
              key={`en-${subtitleUrls.en}`}
              kind="subtitles"
              label="English"
              srcLang="en"
              src={subtitleUrls.en}
              default={subtitle === 'en'}
            />
          )}
        </video>

        {(isBuffering || resolvingArchive) && !loadError && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div className="h-11 w-11 animate-spin rounded-full border-2 border-zinc-600 border-t-[#E11D48]" />
            {resolvingArchive ? (
              <p className="text-xs font-medium text-zinc-300">
                Connexion au serveur Internet Archive…
              </p>
            ) : fallbackNotice ? (
              <p className="rounded-md bg-black/75 px-3 py-1.5 text-xs font-medium text-zinc-200">
                {fallbackNotice}
              </p>
            ) : null}
          </div>
        )}

        {fallbackNotice && !isBuffering && !resolvingArchive && !loadError && (
          <div className="pointer-events-none absolute top-20 left-1/2 z-20 -translate-x-1/2 rounded-md border border-zinc-700/80 bg-[#141418]/90 px-4 py-2 text-xs font-medium text-zinc-100 shadow-xl">
            {fallbackNotice}
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/85 px-6">
            <div className="max-w-md space-y-4 rounded-xl border border-zinc-800 bg-[#141418] p-6 text-center">
              <h3 className="font-display text-lg font-semibold text-white">
                Lecture interrompue
              </h3>
              <p className="text-sm text-zinc-400">{loadError}</p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {serverSources.length > 1 &&
                  serverSources.map((src) =>
                    src.id !== activeSourceId ? (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => handleSelectServer(src.id)}
                        className="cursor-pointer rounded-md bg-[#E11D48] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#BE123C]"
                      >
                        Essayer {src.serverName}
                      </button>
                    ) : null
                  )}
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-md border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom transport bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute right-0 bottom-0 left-0 z-30 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-5 pt-10 pb-5 transition-opacity duration-200 md:px-8 ${
          controlsVisible || !isPlaying ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="group/bar mb-3 flex items-center gap-3">
          <div className="relative flex h-5 flex-1 cursor-pointer items-center">
            <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-700/80 transition-all group-hover/bar:h-1.5">
              <div className="h-full bg-zinc-500/70" style={{ width: `${bufferedPct}%` }} />
            </div>
            <div
              className="pointer-events-none absolute left-0 h-1 rounded-full bg-[#E11D48] transition-all group-hover/bar:h-1.5"
              style={{ width: `${progressPct}%` }}
            />
            <input
              type="range"
              aria-label="Position de lecture"
              min={0}
              max={duration || 0}
              step={0.5}
              value={currentTime}
              onChange={(e) => {
                const next = Number(e.target.value);
                if (videoRef.current) videoRef.current.currentTime = next;
                setCurrentTime(next);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
          <span className="font-mono shrink-0 text-xs tabular-nums text-zinc-300">
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 md:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-white transition-colors hover:bg-zinc-800/80"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="Reculer de 10 secondes"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-zinc-200 transition-colors hover:bg-zinc-800/80"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="Avancer de 10 secondes"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-zinc-200 transition-colors hover:bg-zinc-800/80"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            {hasNextEpisode && (
              <button
                type="button"
                onClick={() => handleSelectEpisode(episodes[nextEpisodeIndex].id)}
                className="flex h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap text-zinc-200 transition-colors hover:bg-zinc-800/80"
              >
                <SkipForward className="h-4 w-4" />
                <span className="hidden sm:inline">Suivant</span>
              </button>
            )}
            <div className="ml-1 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMuted((prev) => !prev)}
                aria-label={muted ? 'Activer le son' : 'Couper le son'}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-zinc-200 transition-colors hover:bg-zinc-800/80"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVolume(val);
                  if (val > 0 && muted) setMuted(false);
                }}
                className="hidden h-1 w-20 cursor-pointer accent-[#E11D48] sm:block"
              />
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-1 md:gap-2">
            {/* Multi-Server / Provider switcher */}
            {serverSources.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'server' ? null : 'server'))}
                  className="flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700/80 bg-zinc-900/80 px-3 text-xs font-medium whitespace-nowrap text-zinc-100 hover:border-zinc-500"
                >
                  <Server className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Serveur</span>
                </button>
                {openMenu === 'server' && (
                  <div className="absolute right-0 bottom-11 w-56 rounded-lg border border-zinc-800 bg-[#141418] p-1.5 shadow-2xl">
                    <p className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
                      Serveurs / Fournisseurs
                    </p>
                    {serverSources.map((src) => {
                      const active = activeSourceId === src.id;
                      return (
                        <button
                          key={src.id}
                          type="button"
                          onClick={() => handleSelectServer(src.id)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#E11D48]/15 text-[#FB7185]'
                              : 'text-zinc-200 hover:bg-zinc-800'
                          }`}
                        >
                          <span className="truncate">{src.serverName}</span>
                          {src.quality && (
                            <span className="font-mono shrink-0 text-[10px] text-zinc-400">
                              {src.quality}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Version VF / VO / VOSTFR */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'version' ? null : 'version'))}
                className="flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700/80 bg-zinc-900/80 px-3 text-xs font-medium whitespace-nowrap text-zinc-100 hover:border-zinc-500"
              >
                <Languages className="h-3.5 w-3.5" />
                <span>{version}</span>
              </button>
              {openMenu === 'version' && (
                <div className="absolute right-0 bottom-11 w-44 rounded-lg border border-zinc-800 bg-[#141418] p-1.5 shadow-2xl">
                  <p className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
                    Version / Audio
                  </p>
                  {item.versions.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleVersionChange(v)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium ${
                        version === v
                          ? 'bg-[#E11D48]/15 text-[#FB7185]'
                          : 'text-zinc-200 hover:bg-zinc-800'
                      }`}
                    >
                      <span>
                        {v === 'VF' ? 'VF · Français' : v === 'VO' ? 'VO · Originale' : 'VOSTFR'}
                      </span>
                      {version === v && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Subtitles */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'sub' ? null : 'sub'))}
                aria-label="Sous-titres"
                className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-medium whitespace-nowrap ${
                  subtitle !== 'off'
                    ? 'border-[#E11D48]/60 bg-[#E11D48]/15 text-white'
                    : 'border-zinc-700/80 bg-zinc-900/80 text-zinc-200 hover:border-zinc-500'
                }`}
              >
                <Subtitles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {subtitle === 'off' ? 'ST' : `ST ${subtitle.toUpperCase()}`}
                </span>
              </button>
              {openMenu === 'sub' && (
                <div className="absolute right-0 bottom-11 w-44 rounded-lg border border-zinc-800 bg-[#141418] p-1.5 shadow-2xl">
                  <p className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">Sous-titres</p>
                  {(
                    [
                      { id: 'off', label: 'Désactivés' },
                      { id: 'fr', label: 'Français' },
                      { id: 'en', label: 'English' },
                    ] as { id: SubtitleLang; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={opt.id !== 'off' && !subtitleUrls[opt.id]}
                      onClick={() => {
                        setSubtitle(opt.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                        subtitle === opt.id
                          ? 'bg-[#E11D48]/15 text-[#FB7185]'
                          : 'text-zinc-200 hover:bg-zinc-800'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {subtitle === opt.id && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Playback speed */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'speed' ? null : 'speed'))}
                className="font-mono flex h-9 cursor-pointer items-center rounded-md border border-zinc-700/80 bg-zinc-900/80 px-2.5 text-xs tabular-nums text-zinc-200 hover:border-zinc-500"
              >
                {speed}x
              </button>
              {openMenu === 'speed' && (
                <div className="absolute right-0 bottom-11 w-28 rounded-lg border border-zinc-800 bg-[#141418] p-1.5 shadow-2xl">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSpeed(s);
                        setOpenMenu(null);
                      }}
                      className={`font-mono flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs tabular-nums ${
                        speed === s
                          ? 'bg-[#E11D48]/15 text-[#FB7185]'
                          : 'text-zinc-200 hover:bg-zinc-800'
                      }`}
                    >
                      <span>{s}x</span>
                      {speed === s && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {episodes.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'episodes' ? null : 'episodes'))}
                  className="flex h-9 cursor-pointer items-center rounded-md border border-zinc-700/80 bg-zinc-900/80 px-3 text-xs font-medium whitespace-nowrap text-zinc-200 hover:border-zinc-500"
                >
                  Épisodes
                </button>
                {openMenu === 'episodes' && (
                  <div className="cinema-scroll absolute right-0 bottom-11 max-h-72 w-72 overflow-y-auto rounded-lg border border-zinc-800 bg-[#141418] p-2 shadow-2xl">
                    <p className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
                      {episodes.length} épisodes
                    </p>
                    {episodes.map((ep) => {
                      const active = ep.id === activeEpisode?.id;
                      return (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() => handleSelectEpisode(ep.id)}
                          className={`mb-1 flex w-full cursor-pointer flex-col rounded-md px-2.5 py-2 text-left transition-colors ${
                            active ? 'bg-[#E11D48]/15 text-white' : 'text-zinc-300 hover:bg-zinc-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-medium">
                            <span className="truncate">
                              {ep.number}. {ep.title}
                            </span>
                            <span className="font-mono shrink-0 text-[11px] text-zinc-400 tabular-nums">
                              {ep.durationMin}m
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeSourceUrl && !activeSourceUrl.toLowerCase().includes('.m3u8') && (
              <a
                href={activeSourceUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Télécharger la vidéo"
                title="Télécharger ce fichier MP4"
                className="flex h-9 w-9 items-center justify-center rounded-md text-zinc-200 transition-colors hover:bg-zinc-800/80 hover:text-white"
              >
                <Download className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={togglePip}
              aria-label="Image dans l'image"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-md text-zinc-200 transition-colors hover:bg-zinc-800/80 sm:flex"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-zinc-200 transition-colors hover:bg-zinc-800/80"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
