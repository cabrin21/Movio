import type {
  Episode,
  LanguageVersion,
  LegalProviderInfo,
  MediaItem,
  MediaType,
  ProviderId,
  StreamSource,
} from '../types/media';

interface ArchiveDoc {
  identifier?: string;
  title?: string | string[];
  year?: number | string;
  description?: string | string[];
  creator?: string | string[];
  downloads?: number;
  language?: string | string[];
}

interface ArchiveFile {
  name?: string;
  format?: string;
  size?: string;
  length?: string;
  title?: string;
}

function asString(value: string | string[] | undefined, fallback = ''): string {
  if (!value) return fallback;
  if (Array.isArray(value)) return String(value[0] ?? fallback);
  return String(value);
}

function stripHtml(raw: string): string {
  return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function parseLengthToMinutes(raw: string | undefined): number {
  if (!raw) return 0;
  if (raw.includes(':')) {
    const parts = raw.split(':').map((p) => Number(p) || 0);
    if (parts.length === 3) return Math.round(parts[0] * 60 + parts[1] + parts[2] / 60);
    if (parts.length === 2) return Math.round(parts[0] + parts[1] / 60);
  }
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.max(1, Math.round(num / 60)) : 0;
}

function detectLanguageVersions(rawLang: string | string[] | undefined, isFrenchQuery: boolean): LanguageVersion[] {
  const joined = Array.isArray(rawLang) ? rawLang.join(' ').toLowerCase() : String(rawLang || '').toLowerCase();
  const isFr = isFrenchQuery || /\b(fr|fre|fra|french|français|francais)\b/.test(joined);
  if (isFr) return ['VF', 'VO'];
  return ['VO'];
}

export const ARCHIVE_PROVIDER_OPTIONS: {
  id: ProviderId;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'cinebox',
    label: 'cabrinomovie HD',
    shortLabel: 'cabrinomovie HD',
    description: 'Sélection ouverte en 4K/HD avec sous-titres FR/EN, téléchargement MP4 et flux adaptatifs HLS.',
  },
  {
    id: 'archive_movies',
    label: 'Films complets (Archive.org)',
    shortLabel: 'Films complets',
    description: 'Longs-métrages complets du domaine public diffusés en direct depuis Internet Archive.',
  },
  {
    id: 'archive_movies_fr',
    label: 'Cinéma français / VF (Archive.org)',
    shortLabel: 'VF · Archive.org',
    description: 'Films et classiques en version française issus des archives publiques.',
  },
  {
    id: 'archive_anime',
    label: 'Animés & Cartoons (Archive.org)',
    shortLabel: 'Animés complets',
    description: 'Films d’animation complets et séries classiques libres de droits.',
  },
  {
    id: 'archive_series',
    label: 'Séries TV classiques (Archive.org)',
    shortLabel: 'Séries classiques',
    description: 'Émissions et séries télévisées anciennes en accès libre.',
  },
];

export const LEGAL_PROVIDERS: LegalProviderInfo[] = [
  {
    id: 'arte',
    name: 'ARTE.tv',
    category: 'Films & Séries',
    access: 'Gratuit public',
    versions: 'VF / VOSTFR',
    description: 'Cinéma international, séries européennes et documentaires complets en haute définition.',
    url: 'https://www.arte.tv/fr/videos/cinema/',
  },
  {
    id: 'francetv',
    name: 'France.tv',
    category: 'Films & Séries',
    access: 'Gratuit public',
    versions: 'VF / VOSTFR',
    description: 'Films complets, séries françaises et internationales, programmes jeunesse et animation.',
    url: 'https://www.france.tv/films/',
  },
  {
    id: 'pluto',
    name: 'Pluto TV France',
    category: 'Films & Séries',
    access: 'Gratuit avec pub',
    versions: 'VF / VO',
    description: 'Milliers de films, séries et chaînes thématiques (y compris animés) en accès libre.',
    url: 'https://pluto.tv/fr/on-demand',
  },
  {
    id: 'plex',
    name: 'Plex Gratuit',
    category: 'Films & Séries',
    access: 'Gratuit avec pub',
    versions: 'VO / VF selon titre',
    description: 'Catalogue légal à la demande regroupant films indépendants, classiques et séries.',
    url: 'https://watch.plex.tv/',
  },
  {
    id: 'rakuten',
    name: 'Rakuten TV Gratuit',
    category: 'Films & Séries',
    access: 'Gratuit avec pub',
    versions: 'VF / VOSTFR',
    description: 'Sélection de longs-métrages gratuits et location/achat des sorties récentes.',
    url: 'https://www.rakuten.tv/fr/gardens/free',
  },
  {
    id: 'crunchyroll',
    name: 'Crunchyroll',
    category: 'Animés',
    access: 'Abonnement',
    versions: 'VF / VOSTFR',
    description: 'Le plus grand catalogue officiel d’animés japonais en simulcast VF et VOSTFR.',
    url: 'https://www.crunchyroll.com/fr',
  },
  {
    id: 'adn',
    name: 'Animation Digital Network (ADN)',
    category: 'Animés',
    access: 'Abonnement',
    versions: 'VF / VOSTFR',
    description: 'Séries animées et films d’animation japonais et français en HD.',
    url: 'https://animationdigitalnetwork.com/',
  },
  {
    id: 'archive',
    name: 'Internet Archive',
    category: 'Archives publiques',
    access: 'Gratuit public',
    versions: 'VO / VF selon archive',
    description: 'Bibliothèque numérique mondiale intégrée directement dans cabrinomovie.',
    url: 'https://archive.org/details/feature_films',
  },
];

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'Connexion trop lente : Internet Archive met trop de temps à répondre. Réessayez.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function searchArchiveCatalog(params: {
  provider: Exclude<ProviderId, 'cinebox'>;
  queryText?: string;
  page?: number;
  rows?: number;
}): Promise<{ items: MediaItem[]; numFound: number }> {
  const { provider, queryText = '', page = 1, rows = 15 } = params;
  const cleaned = queryText.trim().replace(/[()"{}[\]:]/g, ' ').trim();

  let baseClause = 'mediatype:movies AND collection:feature_films';
  let type: MediaType = 'movie';
  let defaultGenre = 'Classique';
  let isFrench = false;

  if (provider === 'archive_movies_fr') {
    baseClause =
      'mediatype:movies AND (collection:feature_films OR collection:classic_cinema OR collection:opensource_movies) AND language:(fre OR fra OR french)';
    type = 'movie';
    defaultGenre = 'Cinéma VF';
    isFrench = true;
  } else if (provider === 'archive_anime') {
    baseClause =
      'mediatype:movies AND (collection:animationandcartoons OR subject:(anime OR animation OR cartoon))';
    type = 'anime';
    defaultGenre = 'Animation';
  } else if (provider === 'archive_series') {
    baseClause = 'mediatype:movies AND (collection:classic_tv OR collection:television)';
    type = 'series';
    defaultGenre = 'Série TV';
  }

  const fullQuery = cleaned
    ? `${baseClause} AND (title:(${cleaned}) OR description:(${cleaned}))`
    : baseClause;

  const url = new URL('https://archive.org/advancedsearch.php');
  url.searchParams.set('q', fullQuery);
  ['identifier', 'title', 'year', 'description', 'creator', 'downloads', 'language'].forEach(
    (field) => url.searchParams.append('fl[]', field)
  );
  url.searchParams.append('sort[]', 'downloads desc');
  url.searchParams.set('rows', String(rows));
  url.searchParams.set('page', String(page));
  url.searchParams.set('output', 'json');

  const res = await fetchWithTimeout(url.toString(), 6000);
  if (!res.ok) {
    throw new Error('Impossible de joindre Internet Archive pour le moment.');
  }

  const json = (await res.json()) as {
    response?: { docs?: ArchiveDoc[]; numFound?: number };
  };
  const docs = json.response?.docs ?? [];
  const numFound = Number(json.response?.numFound ?? docs.length);

  const items: MediaItem[] = docs
    .filter((doc) => typeof doc.identifier === 'string' && doc.identifier.length > 0)
    .map((doc) => {
      const id = String(doc.identifier);
      const rawTitle = asString(doc.title, id);
      const rawDesc = stripHtml(asString(doc.description, ''));
      const rawCreator = asString(doc.creator, 'Archive publique');
      const rawYear = Number(asString(String(doc.year ?? ''), '0'));
      const versions = detectLanguageVersions(doc.language, isFrench);
      const fallbackUrl = `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(id)}.mp4`;

      return {
        id: `ia-${id}`,
        archiveId: id,
        providerName: 'Internet Archive',
        title: rawTitle.slice(0, 120),
        synopsis:
          rawDesc.slice(0, 480) ||
          'Œuvre complète issue de la bibliothèque numérique publique Internet Archive.',
        type,
        genre: defaultGenre,
        year: rawYear >= 1900 && rawYear <= 2030 ? rawYear : 1960,
        durationMin: type === 'series' ? 45 : 85,
        rating: doc.downloads ? `${Math.min(9.4, Math.max(6.8, 6.8 + Math.log10(Math.max(10, doc.downloads)) * 0.4)).toFixed(1)}` : '7.5',
        quality: 'HD',
        director: rawCreator.slice(0, 80),
        cast: ['Domaine public / Archive ouverte'],
        versions,
        posterUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`,
        backdropUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`,
        accentHex: type === 'anime' ? '#F59E0B' : type === 'series' ? '#0EA5E9' : '#E11D48',
        posterPattern: type === 'anime' ? 'orbital' : type === 'series' ? 'waves' : 'monolith',
        streamUrlVo: fallbackUrl,
        streamUrlVf: isFrench ? fallbackUrl : undefined,
        licenseLabel: 'Internet Archive · Accès libre public',
        downloadsCount: doc.downloads,
      };
    });

  return { items, numFound };
}

export async function resolveArchiveStreams(identifier: string): Promise<{
  sources: StreamSource[];
  episodes: Episode[];
  durationMin: number;
  quality: MediaItem['quality'];
}> {
  const res = await fetchWithTimeout(
    `https://archive.org/metadata/${encodeURIComponent(identifier)}`,
    6000
  );
  if (!res.ok) {
    throw new Error('Impossible de récupérer les flux vidéo de cette archive.');
  }
  const data = (await res.json()) as { files?: ArchiveFile[] };
  const files = data.files ?? [];

  const mp4Files = files
    .filter((file) => {
      const name = String(file.name || '').toLowerCase();
      if (!name.endsWith('.mp4')) return false;
      if (name.includes('_sample') || name.includes('trailer')) return false;
      return true;
    })
    .sort((a, b) => Number(b.size || 0) - Number(a.size || 0));

  if (mp4Files.length === 0) {
    throw new Error('Aucun fichier MP4 lisible directement n’a été trouvé dans cette archive.');
  }

  // Group derivatives (e.g., movie.mp4 vs movie_512kb.mp4) vs genuine multi-episode collections
  const primaryFiles = mp4Files.filter((f) => !String(f.name).toLowerCase().includes('_512kb'));
  const candidates = primaryFiles.length > 0 ? primaryFiles : mp4Files;

  // Build server sources for single-file films (HD vs Eco mirror)
  const sources: StreamSource[] = [];
  const mainFile = candidates[0];
  const ecoFile = mp4Files.find(
    (f) => f.name !== mainFile.name && String(f.name).toLowerCase().includes('_512kb')
  );

  sources.push({
    id: `ia-hd-${identifier}`,
    label: 'Archive HD (MP4)',
    serverName: 'Serveur 1 · Archive HD',
    version: 'VO',
    url: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(String(mainFile.name))}`,
    quality: 'HD',
  });

  if (ecoFile) {
    sources.push({
      id: `ia-eco-${identifier}`,
      label: 'Archive Léger (Rapide)',
      serverName: 'Serveur 2 · Miroir Rapide',
      version: 'VO',
      url: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(String(ecoFile.name))}`,
      quality: 'SD',
    });
  }

  // If archive has several distinct episodes/parts (2 to 20 files without being same movie derivative)
  const episodes: Episode[] =
    candidates.length >= 2
      ? candidates
          .slice(0, 20)
          .sort((a, b) => String(a.name).localeCompare(String(b.name)))
          .map((f, idx) => {
            const cleanName = String(f.title || f.name || `Épisode ${idx + 1}`)
              .replace(/\.mp4$/i, '')
              .replace(/[_-]+/g, ' ')
              .trim();
            const epUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(String(f.name))}`;
            return {
              id: `ep-${idx + 1}`,
              season: 1,
              number: idx + 1,
              title: cleanName.slice(0, 80),
              synopsis: 'Flux MP4 direct depuis Internet Archive.',
              durationMin: parseLengthToMinutes(f.length) || 22,
              streamUrlVo: epUrl,
              sources: [
                {
                  id: `ia-ep-${idx + 1}`,
                  label: 'Archive MP4',
                  serverName: 'Serveur 1 · Archive.org',
                  version: 'VO',
                  url: epUrl,
                },
              ],
            };
          })
      : [];

  const durationMin = parseLengthToMinutes(mainFile.length) || (episodes.length > 0 ? episodes.reduce((acc, e) => acc + e.durationMin, 0) : 75);

  return {
    sources,
    episodes,
    durationMin,
    quality: Number(mainFile.size || 0) > 250_000_000 ? 'HD' : 'SD',
  };
}

export interface ParsedM3uEntry {
  title: string;
  url: string;
  posterUrl?: string;
  group?: string;
}

export function parseM3uPlaylist(content: string): ParsedM3uEntry[] {
  const lines = content.split(/\r?\n/);
  const entries: ParsedM3uEntry[] = [];
  let pendingTitle = '';
  let pendingLogo = '';
  let pendingGroup = '';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const logoMatch = line.match(/tvg-logo="([^"]+)"/i);
      const groupMatch = line.match(/group-title="([^"]+)"/i);
      const commaIdx = line.lastIndexOf(',');
      pendingLogo = logoMatch?.[1]?.startsWith('https://') ? logoMatch[1] : '';
      pendingGroup = groupMatch?.[1] || '';
      pendingTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : 'Flux M3U';
    } else if (line.startsWith('https://')) {
      entries.push({
        title: (pendingTitle || 'Flux vidéo').slice(0, 140),
        url: line,
        posterUrl: pendingLogo || undefined,
        group: pendingGroup || 'Playlist M3U',
      });
      pendingTitle = '';
      pendingLogo = '';
      pendingGroup = '';
    }
  }

  return entries.slice(0, 25);
}
