export type MediaType = 'movie' | 'series' | 'anime';

export type LanguageVersion = 'VF' | 'VO' | 'VOSTFR';

export type SubtitleLang = 'off' | 'fr' | 'en';

export type NavSection = 'home' | 'movies' | 'series' | 'anime' | 'watchlist' | 'add';

export type ProviderId =
  | 'cinebox'
  | 'archive_movies'
  | 'archive_movies_fr'
  | 'archive_anime'
  | 'archive_series';

export interface SubtitleCue {
  startSec: number;
  endSec: number;
  fr: string;
  en: string;
}

export interface StreamSource {
  id: string;
  label: string;
  serverName: string;
  version: LanguageVersion;
  url: string;
  isHls?: boolean;
  quality?: string;
}

export interface Episode {
  id: string;
  season: number;
  number: number;
  title: string;
  synopsis: string;
  durationMin: number;
  streamUrlVo: string;
  streamUrlVf?: string;
  isHls?: boolean;
  cues?: SubtitleCue[];
  sources?: StreamSource[];
}

export interface MediaItem {
  id: string;
  title: string;
  originalTitle?: string;
  synopsis: string;
  type: MediaType;
  genre: string;
  year: number;
  durationMin: number;
  rating: string;
  quality: '4K' | '1080p HD' | '720p HD' | 'HD' | 'SD';
  director: string;
  cast: string[];
  versions: LanguageVersion[];
  featured?: boolean;
  posterUrl?: string;
  backdropUrl?: string;
  accentHex: string;
  posterPattern?: 'horizon' | 'orbital' | 'monolith' | 'waves';
  streamUrlVo: string;
  streamUrlVf?: string;
  isHls?: boolean;
  subtitleFrUrl?: string;
  cues?: SubtitleCue[];
  sources?: StreamSource[];
  episodes?: Episode[];
  isCustom?: boolean;
  licenseLabel: string;
  providerName?: string;
  archiveId?: string;
  downloadsCount?: number;
}

export interface PlaybackProgressRecord {
  mediaId: string;
  episodeId?: string;
  positionSec: number;
  durationSec: number;
  version: LanguageVersion;
  subtitle: SubtitleLang;
  completed: boolean;
  updatedAtMs: number;
}

export interface UserPreferences {
  displayName: string;
  preferredVersion: LanguageVersion;
  preferredSubtitle: SubtitleLang;
}

export interface CustomMediaInput {
  title: string;
  synopsis: string;
  type: 'movie' | 'series';
  genre: string;
  year: number;
  durationMin: number;
  director: string;
  versions: LanguageVersion[];
  streamUrlVo: string;
  streamUrlVf?: string;
  subtitleFrUrl?: string;
  posterUrl?: string;
  accentHex?: string;
}

export interface LegalProviderInfo {
  id: string;
  name: string;
  category: 'Films & Séries' | 'Animés' | 'Archives publiques';
  access: 'Gratuit avec pub' | 'Gratuit public' | 'Abonnement';
  versions: string;
  description: string;
  url: string;
}
