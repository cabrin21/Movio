export interface JikanGenre {
  mal_id: number;
  name: string;
}

export interface AnimeCatalogItem {
  malId: number;
  title: string;
  titleEnglish?: string;
  titleJapanese?: string;
  posterUrl: string;
  synopsis: string;
  score: string;
  year: number;
  episodesCount: number | null;
  status: string;
  type: string;
  duration: string;
  genres: string[];
  studios: string[];
  trailerEmbedUrl?: string;
  trailerYoutubeUrl?: string;
  malUrl: string;
  accentHex?: string;
}

export interface AnimeEpisodeItem {
  number: number;
  title: string;
  titleJapanese?: string;
  aired?: string;
  filler: boolean;
  recap: boolean;
  score?: number;
}

export const ANIME_GENRE_OPTIONS: {
  id: string;
  label: string;
  malGenreId?: number;
  anilistGenre?: string;
}[] = [
  { id: 'all', label: 'Tous' },
  { id: 'shonen', label: 'Shonen', malGenreId: 27 },
  { id: 'action', label: 'Action', malGenreId: 1, anilistGenre: 'Action' },
  { id: 'adventure', label: 'Aventure', malGenreId: 2, anilistGenre: 'Adventure' },
  { id: 'fantasy', label: 'Fantastique', malGenreId: 10, anilistGenre: 'Fantasy' },
  { id: 'scifi', label: 'Sci-Fi', malGenreId: 24, anilistGenre: 'Sci-Fi' },
  { id: 'comedy', label: 'Comédie', malGenreId: 4, anilistGenre: 'Comedy' },
  { id: 'drama', label: 'Drame', malGenreId: 8, anilistGenre: 'Drama' },
  { id: 'horror', label: 'Horreur', malGenreId: 14, anilistGenre: 'Horror' },
  { id: 'romance', label: 'Romance', malGenreId: 22, anilistGenre: 'Romance' },
  { id: 'sports', label: 'Sport', malGenreId: 30, anilistGenre: 'Sports' },
  { id: 'supernatural', label: 'Surnaturel', malGenreId: 37, anilistGenre: 'Supernatural' },
  { id: 'seinen', label: 'Seinen', malGenreId: 42 },
];

export const POPULAR_MANGA_QUICK_SEARCHES = [
  'Naruto',
  'Black Clover',
  'One Piece',
  'Avatar',
  'Demon Slayer',
  'Jujutsu Kaisen',
  'Attack on Titan',
  'Dragon Ball',
  'Bleach',
];

// Instant zero-wait starter catalog so the Mangas tab NEVER hangs on a blank spinner
export const STARTER_MANGA_CATALOG: AnimeCatalogItem[] = [
  {
    malId: 20,
    title: 'Naruto',
    titleEnglish: 'Naruto',
    posterUrl: '',
    synopsis:
      'Naruto Uzumaki, un jeune ninja orphelin porteur du démon renard à neuf queues, rêve de devenir Hokage pour gagner la reconnaissance de son village.',
    score: '8.0',
    year: 2002,
    episodesCount: 220,
    status: 'Terminé',
    type: 'TV',
    duration: '23 min',
    genres: ['Action', 'Aventure', 'Fantastique', 'Shonen'],
    studios: ['Studio Pierrot'],
    malUrl: 'https://myanimelist.net/anime/20/Naruto',
    accentHex: '#F97316',
  },
  {
    malId: 1735,
    title: 'Naruto: Shippuden',
    titleEnglish: 'Naruto Shippuden',
    posterUrl: '',
    synopsis:
      'Après deux ans d’entraînement intensif avec Jiraiya, Naruto revient à Konoha pour ramener Sasuke et affronter l’organisation Akatsuki.',
    score: '8.3',
    year: 2007,
    episodesCount: 500,
    status: 'Terminé',
    type: 'TV',
    duration: '23 min',
    genres: ['Action', 'Aventure', 'Fantastique', 'Shonen'],
    studios: ['Studio Pierrot'],
    malUrl: 'https://myanimelist.net/anime/1735/Naruto__Shippuuden',
    accentHex: '#EA580C',
  },
  {
    malId: 34572,
    title: 'Black Clover',
    titleEnglish: 'Black Clover',
    posterUrl: '',
    synopsis:
      'Né sans la moindre magie dans un royaume où elle décide de tout, Asta obtient un grimoire à cinq feuilles renfermant l’anti-magie et vise le titre d’Empereur-Mage.',
    score: '8.1',
    year: 2017,
    episodesCount: 170,
    status: 'Terminé',
    type: 'TV',
    duration: '23 min',
    genres: ['Action', 'Fantastique', 'Comédie', 'Shonen'],
    studios: ['Studio Pierrot'],
    malUrl: 'https://myanimelist.net/anime/34572/Black_Clover',
    accentHex: '#10B981',
  },
  {
    malId: 21,
    title: 'One Piece',
    titleEnglish: 'One Piece',
    posterUrl: '',
    synopsis:
      'Monkey D. Luffy part à l’aventure sur Grand Line avec son équipage du Chapeau de Paille pour trouver le légendaire trésor One Piece et devenir le Roi des Pirates.',
    score: '8.7',
    year: 1999,
    episodesCount: null,
    status: 'En cours',
    type: 'TV',
    duration: '24 min',
    genres: ['Action', 'Aventure', 'Fantastique', 'Shonen'],
    studios: ['Toei Animation'],
    malUrl: 'https://myanimelist.net/anime/21/One_Piece',
    accentHex: '#E11D48',
  },
  {
    malId: 38000,
    title: 'Demon Slayer',
    titleEnglish: 'Kimetsu no Yaiba',
    posterUrl: '',
    synopsis:
      'Après le massacre de sa famille par un démon, Tanjiro Kamado devient pourfendeur de démons afin de sauver sa sœur Nezuko transformée en créature démoniaque.',
    score: '8.5',
    year: 2019,
    episodesCount: 55,
    status: 'En cours',
    type: 'TV',
    duration: '23 min',
    genres: ['Action', 'Fantastique', 'Surnaturel', 'Shonen'],
    studios: ['ufotable'],
    malUrl: 'https://myanimelist.net/anime/38000/Kimetsu_no_Yaiba',
    accentHex: '#DC2626',
  },
  {
    malId: 40748,
    title: 'Jujutsu Kaisen',
    titleEnglish: 'Jujutsu Kaisen',
    posterUrl: '',
    synopsis:
      'En avalant un doigt maudit pour sauver ses amis, Yuji Itadori devient l’hôte de Ryomen Sukuna et rejoint l’école d’exorcisme de Tokyo.',
    score: '8.6',
    year: 2020,
    episodesCount: 47,
    status: 'En cours',
    type: 'TV',
    duration: '23 min',
    genres: ['Action', 'Fantastique', 'Surnaturel', 'Shonen'],
    studios: ['MAPPA'],
    malUrl: 'https://myanimelist.net/anime/40748/Jujutsu_Kaisen',
    accentHex: '#6366F1',
  },
  {
    malId: 16498,
    title: 'L’Attaque des Titans',
    titleEnglish: 'Attack on Titan',
    posterUrl: '',
    synopsis:
      'Retranchée derrière de gigantesques murailles pour se protéger des Titans, l’humanité voit son équilibre brisé le jour où le Titan Colossal apparaît.',
    score: '8.6',
    year: 2013,
    episodesCount: 89,
    status: 'Terminé',
    type: 'TV',
    duration: '24 min',
    genres: ['Action', 'Drame', 'Horreur', 'Shonen'],
    studios: ['Wit Studio', 'MAPPA'],
    malUrl: 'https://myanimelist.net/anime/16498/Shingeki_no_Kyojin',
    accentHex: '#B45309',
  },
  {
    malId: 813,
    title: 'Dragon Ball Z',
    titleEnglish: 'Dragon Ball Z',
    posterUrl: '',
    synopsis:
      'Son Goku et ses alliés défendent la Terre contre des ennemis venus de l’espace, des Saiyans à Freezer, Cell et Majin Boo.',
    score: '8.2',
    year: 1989,
    episodesCount: 291,
    status: 'Terminé',
    type: 'TV',
    duration: '24 min',
    genres: ['Action', 'Aventure', 'Sci-Fi', 'Shonen'],
    studios: ['Toei Animation'],
    malUrl: 'https://myanimelist.net/anime/813/Dragon_Ball_Z',
    accentHex: '#F59E0B',
  },
  {
    malId: 269,
    title: 'Bleach',
    titleEnglish: 'Bleach',
    posterUrl: '',
    synopsis:
      'Ichigo Kurosaki hérite des pouvoirs de Shinigami et protège les vivants des Hollows tout en découvrant les secrets de la Soul Society.',
    score: '8.0',
    year: 2004,
    episodesCount: 366,
    status: 'Terminé',
    type: 'TV',
    duration: '24 min',
    genres: ['Action', 'Aventure', 'Surnaturel', 'Shonen'],
    studios: ['Studio Pierrot'],
    malUrl: 'https://myanimelist.net/anime/269/Bleach',
    accentHex: '#0EA5E9',
  },
  {
    malId: 11061,
    title: 'Hunter x Hunter',
    titleEnglish: 'Hunter x Hunter (2011)',
    posterUrl: '',
    synopsis:
      'Gon Freecss passe le redoutable examen des Hunters pour retrouver son père légendaire et croise le chemin de Killua, Kurapika et Leorio.',
    score: '9.0',
    year: 2011,
    episodesCount: 148,
    status: 'Terminé',
    type: 'TV',
    duration: '23 min',
    genres: ['Action', 'Aventure', 'Fantastique', 'Shonen'],
    studios: ['Madhouse'],
    malUrl: 'https://myanimelist.net/anime/11061/Hunter_x_Hunter_2011',
    accentHex: '#22C55E',
  },
  {
    malId: 1535,
    title: 'Death Note',
    titleEnglish: 'Death Note',
    posterUrl: '',
    synopsis:
      'Light Yagami découvre un carnet surnaturel capable de tuer toute personne dont on écrit le nom, déclenchant un duel psychologique avec le détective L.',
    score: '8.6',
    year: 2006,
    episodesCount: 37,
    status: 'Terminé',
    type: 'TV',
    duration: '23 min',
    genres: ['Drame', 'Surnaturel', 'Suspense', 'Shonen'],
    studios: ['Madhouse'],
    malUrl: 'https://myanimelist.net/anime/1535/Death_Note',
    accentHex: '#71717A',
  },
  {
    malId: 52299,
    title: 'Solo Leveling',
    titleEnglish: 'Solo Leveling',
    posterUrl: '',
    synopsis:
      'Sung Jinwoo, chasseur de rang E considéré comme le plus faible de l’humanité, reçoit un système mystérieux lui permettant de progresser sans limite.',
    score: '8.3',
    year: 2024,
    episodesCount: 25,
    status: 'En cours',
    type: 'TV',
    duration: '23 min',
    genres: ['Action', 'Aventure', 'Fantastique'],
    studios: ['A-1 Pictures'],
    malUrl: 'https://myanimelist.net/anime/52299/Ore_dake_Level_Up_na_Ken',
    accentHex: '#8B5CF6',
  },
  {
    malId: 900001,
    title: 'Avatar, le dernier maître de l’air',
    titleEnglish: 'Avatar: The Last Airbender',
    posterUrl: '',
    synopsis:
      'Aang, le dernier maître de l’air et Avatar réincarné, doit maîtriser les quatre éléments avec Katara et Sokka pour mettre fin à la guerre de la Nation du Feu.',
    score: '9.3',
    year: 2005,
    episodesCount: 61,
    status: 'Terminé',
    type: 'Série animée',
    duration: '23 min',
    genres: ['Action', 'Aventure', 'Fantastique', 'Comédie'],
    studios: ['Nickelodeon Animation'],
    malUrl: 'https://www.justwatch.com/fr/recherche?q=Avatar%20Last%20Airbender',
    accentHex: '#0284C7',
  },
  {
    malId: 5114,
    title: 'Fullmetal Alchemist: Brotherhood',
    titleEnglish: 'Fullmetal Alchemist: Brotherhood',
    posterUrl: '',
    synopsis:
      'Les frères Edward et Alphonse Elric parcourent le monde à la recherche de la Pierre philosophale pour réparer le prix terrible de leur alchimie interdite.',
    score: '9.1',
    year: 2009,
    episodesCount: 64,
    status: 'Terminé',
    type: 'TV',
    duration: '24 min',
    genres: ['Action', 'Aventure', 'Drame', 'Fantastique'],
    studios: ['Bones'],
    malUrl: 'https://myanimelist.net/anime/5114/Fullmetal_Alchemist__Brotherhood',
    accentHex: '#D97706',
  },
  {
    malId: 31964,
    title: 'My Hero Academia',
    titleEnglish: 'Boku no Hero Academia',
    posterUrl: '',
    synopsis:
      'Dans un monde où presque tout le monde possède un Alter, Izuku Midoriya hérite du pouvoir de son idole All Might et intègre le lycée Yuei.',
    score: '7.9',
    year: 2016,
    episodesCount: 159,
    status: 'En cours',
    type: 'TV',
    duration: '24 min',
    genres: ['Action', 'Comédie', 'Shonen'],
    studios: ['Bones'],
    malUrl: 'https://myanimelist.net/anime/31964/Boku_no_Hero_Academia',
    accentHex: '#16A34A',
  },
];

const GENRE_FR_MAP: Record<string, string> = {
  Action: 'Action',
  Adventure: 'Aventure',
  Comedy: 'Comédie',
  Drama: 'Drame',
  Fantasy: 'Fantastique',
  Horror: 'Horreur',
  Mystery: 'Mystère',
  Romance: 'Romance',
  'Sci-Fi': 'Sci-Fi',
  Sports: 'Sport',
  Supernatural: 'Surnaturel',
  Suspense: 'Suspense',
  Shounen: 'Shonen',
  Seinen: 'Seinen',
  Shoujo: 'Shojo',
};

function stripHtml(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function translateStatus(raw?: string): string {
  if (!raw) return 'Série';
  const low = raw.toLowerCase();
  if (low.includes('currently') || low === 'releasing') return 'En cours';
  if (low.includes('finished')) return 'Terminé';
  if (low.includes('not yet') || low === 'not_yet_released') return 'À venir';
  return raw;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 5500) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export function filterStarterCatalog(query = '', genreId = 'all'): AnimeCatalogItem[] {
  const q = query.trim().toLowerCase();
  const genreObj = ANIME_GENRE_OPTIONS.find((g) => g.id === genreId);
  return STARTER_MANGA_CATALOG.filter((item) => {
    if (genreObj && genreId !== 'all') {
      const match = item.genres.some(
        (g) => g.toLowerCase() === genreObj.label.toLowerCase()
      );
      if (!match) return false;
    }
    if (q) {
      const hay = `${item.title} ${item.titleEnglish || ''} ${item.synopsis} ${item.genres.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

async function searchViaJikan(params: {
  query: string;
  genreId?: number;
  page: number;
  limit: number;
}): Promise<{ items: AnimeCatalogItem[]; hasNextPage: boolean }> {
  const url = new URL('https://api.jikan.moe/v4/anime');
  url.searchParams.set('page', String(params.page));
  url.searchParams.set('limit', String(params.limit));
  url.searchParams.set('sfw', 'true');

  if (params.query.trim()) {
    url.searchParams.set('q', params.query.trim());
  } else {
    url.searchParams.set('order_by', 'popularity');
    url.searchParams.set('sort', 'asc');
  }
  if (params.genreId) {
    url.searchParams.set('genres', String(params.genreId));
  }

  const res = await fetchWithTimeout(url.toString(), {}, 5500);
  if (!res.ok) throw new Error(`Jikan HTTP ${res.status}`);

  const json = (await res.json()) as {
    data?: {
      mal_id: number;
      url?: string;
      title?: string;
      title_english?: string;
      title_japanese?: string;
      synopsis?: string;
      score?: number | null;
      year?: number | null;
      aired?: { prop?: { from?: { year?: number | null } } };
      episodes?: number | null;
      status?: string;
      type?: string;
      duration?: string;
      images?: { jpg?: { large_image_url?: string; image_url?: string } };
      genres?: JikanGenre[];
      demographics?: JikanGenre[];
      studios?: { name: string }[];
      trailer?: { embed_url?: string | null; url?: string | null };
    }[];
    pagination?: { has_next_page?: boolean };
  };

  const items: AnimeCatalogItem[] = (json.data ?? []).map((raw) => {
    const combinedGenres = [...(raw.genres ?? []), ...(raw.demographics ?? [])].map(
      (g) => GENRE_FR_MAP[g.name] || g.name
    );
    const derivedYear = raw.year || raw.aired?.prop?.from?.year || 0;
    const rawEmbed = raw.trailer?.embed_url || undefined;
    return {
      malId: raw.mal_id,
      title: raw.title || 'Sans titre',
      titleEnglish: raw.title_english || undefined,
      titleJapanese: raw.title_japanese || undefined,
      posterUrl: raw.images?.jpg?.large_image_url || raw.images?.jpg?.image_url || '',
      synopsis: raw.synopsis || 'Synopsis non disponible pour cette œuvre.',
      score: raw.score ? raw.score.toFixed(1) : '—',
      year: derivedYear,
      episodesCount: raw.episodes ?? null,
      status: translateStatus(raw.status),
      type: raw.type || 'TV',
      duration: raw.duration || '24 min',
      genres: Array.from(new Set(combinedGenres)).slice(0, 4),
      studios: (raw.studios ?? []).map((s) => s.name).slice(0, 2),
      trailerEmbedUrl: rawEmbed ? rawEmbed.replace('autoplay=1', 'autoplay=0') : undefined,
      trailerYoutubeUrl: raw.trailer?.url || undefined,
      malUrl: raw.url || `https://myanimelist.net/anime/${raw.mal_id}`,
    };
  });

  return { items, hasNextPage: Boolean(json.pagination?.has_next_page) };
}

async function searchViaAniList(params: {
  query: string;
  anilistGenre?: string;
  page: number;
  limit: number;
}): Promise<{ items: AnimeCatalogItem[]; hasNextPage: boolean }> {
  const gql = `
    query ($page: Int, $perPage: Int, $search: String, $genre: String) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { hasNextPage }
        media(type: ANIME, search: $search, genre: $genre, isAdult: false, sort: POPULARITY_DESC) {
          id
          idMal
          title { romaji english native }
          coverImage { large }
          description(asHtml: false)
          averageScore
          seasonYear
          episodes
          status
          format
          duration
          genres
          studios(isMain: true) { nodes { name } }
          trailer { id site }
          siteUrl
        }
      }
    }
  `;

  const variables: Record<string, unknown> = {
    page: params.page,
    perPage: params.limit,
  };
  if (params.query.trim()) variables.search = params.query.trim();
  if (params.anilistGenre) variables.genre = params.anilistGenre;

  const res = await fetchWithTimeout(
    'https://graphql.anilist.co',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: gql, variables }),
    },
    5500
  );
  if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);

  const json = (await res.json()) as {
    data?: {
      Page?: {
        pageInfo?: { hasNextPage?: boolean };
        media?: {
          id: number;
          idMal?: number | null;
          title?: { romaji?: string; english?: string; native?: string };
          coverImage?: { large?: string };
          description?: string;
          averageScore?: number | null;
          seasonYear?: number | null;
          episodes?: number | null;
          status?: string;
          format?: string;
          duration?: number | null;
          genres?: string[];
          studios?: { nodes?: { name: string }[] };
          trailer?: { id?: string; site?: string } | null;
          siteUrl?: string;
        }[];
      };
    };
  };

  const mediaList = json.data?.Page?.media ?? [];
  const items: AnimeCatalogItem[] = mediaList.map((m) => {
    const isYt = m.trailer?.site === 'youtube' && m.trailer?.id;
    return {
      malId: m.idMal || m.id,
      title: m.title?.english || m.title?.romaji || 'Sans titre',
      titleEnglish: m.title?.english || undefined,
      titleJapanese: m.title?.native || undefined,
      posterUrl: m.coverImage?.large || '',
      synopsis: stripHtml(m.description) || 'Synopsis non disponible.',
      score: m.averageScore ? (m.averageScore / 10).toFixed(1) : '—',
      year: m.seasonYear || 0,
      episodesCount: m.episodes ?? null,
      status: translateStatus(m.status),
      type: m.format || 'TV',
      duration: m.duration ? `${m.duration} min` : '24 min',
      genres: (m.genres ?? []).map((g) => GENRE_FR_MAP[g] || g).slice(0, 4),
      studios: (m.studios?.nodes ?? []).map((s) => s.name).slice(0, 2),
      trailerEmbedUrl: isYt ? `https://www.youtube.com/embed/${m.trailer!.id}?autoplay=0` : undefined,
      trailerYoutubeUrl: isYt ? `https://www.youtube.com/watch?v=${m.trailer!.id}` : undefined,
      malUrl: m.siteUrl || `https://myanimelist.net/anime/${m.idMal || m.id}`,
    };
  });

  return { items, hasNextPage: Boolean(json.data?.Page?.pageInfo?.hasNextPage) };
}

export async function searchAnimeCatalog(params: {
  query?: string;
  genreKey?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: AnimeCatalogItem[]; hasNextPage: boolean; source: 'jikan' | 'anilist' | 'local' }> {
  const { query = '', genreKey = 'all', page = 1, limit = 15 } = params;
  const genreObj = ANIME_GENRE_OPTIONS.find((g) => g.id === genreKey);

  // Try AniList first (faster CDN, simpler CORS, fewer 429 limits), then Jikan, then instant local fallback
  try {
    const res = await searchViaAniList({
      query,
      anilistGenre: genreObj?.anilistGenre,
      page,
      limit,
    });
    if (res.items.length > 0) return { ...res, source: 'anilist' };
  } catch {
    // Fall back to Jikan below
  }

  try {
    const res = await searchViaJikan({
      query,
      genreId: genreObj?.malGenreId,
      page,
      limit,
    });
    if (res.items.length > 0) return { ...res, source: 'jikan' };
  } catch {
    // Fall back to local curated catalog below
  }

  return {
    items: filterStarterCatalog(query, genreKey),
    hasNextPage: false,
    source: 'local',
  };
}

export async function fetchAnimeEpisodes(
  malId: number,
  page = 1
): Promise<{ episodes: AnimeEpisodeItem[]; hasNextPage: boolean }> {
  if (malId >= 900000) {
    return { episodes: [], hasNextPage: false };
  }
  const url = `https://api.jikan.moe/v4/anime/${encodeURIComponent(String(malId))}/episodes?page=${page}`;
  const res = await fetchWithTimeout(url, {}, 5500);
  if (!res.ok) {
    throw new Error('Liste détaillée des épisodes indisponible pour le moment.');
  }
  const json = (await res.json()) as {
    data?: {
      mal_id: number;
      title?: string;
      title_japanese?: string;
      aired?: string;
      filler?: boolean;
      recap?: boolean;
      score?: number | null;
    }[];
    pagination?: { has_next_page?: boolean };
  };

  const episodes: AnimeEpisodeItem[] = (json.data ?? []).map((ep) => ({
    number: ep.mal_id,
    title: ep.title || `Épisode ${ep.mal_id}`,
    titleJapanese: ep.title_japanese || undefined,
    aired: ep.aired ? ep.aired.slice(0, 10) : undefined,
    filler: Boolean(ep.filler),
    recap: Boolean(ep.recap),
    score: ep.score ?? undefined,
  }));

  return {
    episodes,
    hasNextPage: Boolean(json.pagination?.has_next_page),
  };
}
