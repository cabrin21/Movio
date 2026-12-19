import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Upload } from 'lucide-react';
import { ALL_GENRES } from '../data/catalog';
import { parseM3uPlaylist, type ParsedM3uEntry } from '../lib/archiveApi';
import type { CustomMediaInput, LanguageVersion } from '../types/media';

interface AddMediaViewProps {
  user: User | null;
  onSignIn: () => void;
  onAdd: (input: CustomMediaInput) => Promise<void>;
  onCancel: () => void;
}

const GENRE_OPTIONS = ALL_GENRES.filter((g) => g !== 'Tous');

export function AddMediaView({ user, onSignIn, onAdd, onCancel }: AddMediaViewProps) {
  const [mode, setMode] = useState<'single' | 'm3u'>('single');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'movie' | 'series'>('movie');
  const [genre, setGenre] = useState('Science-Fiction');
  const [year, setYear] = useState('2025');
  const [durationMin, setDurationMin] = useState('90');
  const [director, setDirector] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [streamUrlVo, setStreamUrlVo] = useState('');
  const [streamUrlVf, setStreamUrlVf] = useState('');
  const [subtitleFrUrl, setSubtitleFrUrl] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [versions, setVersions] = useState<LanguageVersion[]>(['VO', 'VF']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // M3U import state
  const [m3uText, setM3uText] = useState('');
  const [parsedEntries, setParsedEntries] = useState<ParsedM3uEntry[]>([]);

  const toggleVersion = (v: LanguageVersion) => {
    setVersions((prev) =>
      prev.includes(v)
        ? prev.length > 1
          ? prev.filter((item) => item !== v)
          : prev
        : [...prev, v]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError('Veuillez saisir un titre.');
      return;
    }
    if (!streamUrlVo.trim().startsWith('https://')) {
      setError('L’URL du flux vidéo principal (VO) doit commencer par https://');
      return;
    }
    if (streamUrlVf.trim() && !streamUrlVf.trim().startsWith('https://')) {
      setError('L’URL du flux vidéo VF doit commencer par https://');
      return;
    }
    if (subtitleFrUrl.trim() && !subtitleFrUrl.trim().startsWith('https://')) {
      setError('L’URL des sous-titres (.vtt) doit commencer par https://');
      return;
    }
    if (posterUrl.trim() && !posterUrl.trim().startsWith('https://')) {
      setError('L’URL de l’affiche doit commencer par https://');
      return;
    }

    setSubmitting(true);
    try {
      await onAdd({
        title: title.trim(),
        type,
        genre,
        year: Number(year) || 2025,
        durationMin: Number(durationMin) || 90,
        director: director.trim() || 'Indépendant',
        synopsis: synopsis.trim(),
        versions,
        streamUrlVo: streamUrlVo.trim(),
        streamUrlVf: streamUrlVf.trim() || undefined,
        subtitleFrUrl: subtitleFrUrl.trim() || undefined,
        posterUrl: posterUrl.trim() || undefined,
        accentHex: '#E11D48',
      });
      setSuccess('Titre ajouté à votre bibliothèque privée. Il apparaît dans votre catalogue.');
      setTitle('');
      setSynopsis('');
      setDirector('');
      setStreamUrlVo('');
      setStreamUrlVf('');
      setSubtitleFrUrl('');
      setPosterUrl('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Impossible d’enregistrer ce titre pour le moment.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleParseM3u = (raw: string) => {
    setM3uText(raw);
    setError(null);
    setSuccess(null);
    const items = parseM3uPlaylist(raw);
    setParsedEntries(items);
  };

  const handleM3uFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    handleParseM3u(text);
  };

  const handleImportM3u = async () => {
    if (parsedEntries.length === 0) {
      setError('Aucun lien HTTPS valide détecté dans la playlist M3U.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    let addedCount = 0;
    try {
      for (const entry of parsedEntries.slice(0, 10)) {
        await onAdd({
          title: entry.title,
          type: 'movie',
          genre: entry.group || 'Classique',
          year: 2025,
          durationMin: 90,
          director: 'Playlist M3U',
          synopsis: `Importé depuis votre playlist légale (${entry.group || 'M3U'}).`,
          versions: ['VO', 'VF'],
          streamUrlVo: entry.url,
          posterUrl: entry.posterUrl,
          accentHex: '#E11D48',
        });
        addedCount += 1;
      }
      setSuccess(`${addedCount} flux ajoutés à votre bibliothèque personnelle.`);
      setM3uText('');
      setParsedEntries([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erreur lors de l’import de la playlist M3U.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-5 pt-32 pb-24 text-center md:px-10">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white">
          Ajoutez vos sources ou playlists M3U
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-zinc-400">
          Connectez-vous avec Google pour enregistrer vos liens légaux MP4, WebM, HLS (.m3u8) ou
          importer une playlist M3U complète avec pistes VF et VO. Tout reste privé et synchronisé
          sur vos appareils.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onSignIn}
            className="cursor-pointer rounded-md bg-[#E11D48] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C]"
          >
            Se connecter avec Google
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-md border border-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-900"
          >
            Retour
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-5 pt-28 pb-24 md:px-10">
      <div className="mb-6 space-y-2 border-b border-zinc-800/80 pb-5">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white">
          Ajouter à ma bibliothèque
        </h1>
        <p className="text-sm leading-relaxed text-zinc-400">
          Importez un film/série avec pistes VF & VO ou une playlist légale{' '}
          <span className="font-mono text-xs text-zinc-300">.m3u / .m3u8</span>.
        </p>
      </div>

      {/* Mode switch */}
      <div className="mb-7 inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-[#141418] p-1">
        <button
          type="button"
          onClick={() => {
            setMode('single');
            setError(null);
            setSuccess(null);
          }}
          className={`cursor-pointer rounded px-4 py-1.5 text-xs font-semibold transition-colors ${
            mode === 'single' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
          }`}
        >
          Un titre (VF / VO)
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('m3u');
            setError(null);
            setSuccess(null);
          }}
          className={`cursor-pointer rounded px-4 py-1.5 text-xs font-semibold transition-colors ${
            mode === 'm3u' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
          }`}
        >
          Importer une playlist M3U
        </button>
      </div>

      {mode === 'm3u' ? (
        <div className="space-y-5">
          <label className="flex cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-dashed border-zinc-700 bg-[#141418] px-5 py-6 text-sm text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white">
            <Upload className="h-4 w-4 text-[#FB7185]" />
            <span>Choisir un fichier .m3u ou .m3u8</span>
            <input
              type="file"
              accept=".m3u,.m3u8,text/plain"
              onChange={(e) => void handleM3uFile(e)}
              className="hidden"
            />
          </label>

          <div>
            <label htmlFor="m3u-raw" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Ou collez le contenu de votre playlist M3U (liens HTTPS uniquement)
            </label>
            <textarea
              id="m3u-raw"
              rows={7}
              value={m3uText}
              onChange={(e) => handleParseM3u(e.target.value)}
              placeholder={`#EXTM3U\n#EXTINF:-1 group-title="Films",Mon Film HD\nhttps://exemple.com/film.m3u8`}
              className="font-mono w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          {parsedEntries.length > 0 && (
            <div className="space-y-2 rounded-lg border border-zinc-800 bg-[#141418] p-4">
              <p className="text-xs font-semibold text-zinc-200">
                {parsedEntries.length} flux détectés (import jusqu’à 10 titres par lot)
              </p>
              <ul className="max-h-48 divide-y divide-zinc-800/70 overflow-y-auto text-xs text-zinc-400">
                {parsedEntries.slice(0, 10).map((entry, idx) => (
                  <li key={`${entry.url}-${idx}`} className="flex items-center justify-between gap-3 py-2">
                    <span className="truncate font-medium text-zinc-200">{entry.title}</span>
                    <span className="shrink-0 text-zinc-500">{entry.group}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && (
            <p className="rounded-md border border-red-900/70 bg-red-950/40 px-4 py-3 text-xs text-red-200">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-md border border-emerald-900/70 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
              {success}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={submitting || parsedEntries.length === 0}
              onClick={() => void handleImportM3u()}
              className="cursor-pointer rounded-md bg-[#E11D48] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-50"
            >
              {submitting ? 'Importation…' : 'Importer dans ma bibliothèque'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="cursor-pointer rounded-md border border-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-900"
            >
              Retour
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-zinc-300" htmlFor="media-title">
                Titre
              </label>
              <input
                id="media-title"
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Mon film indépendant"
                className="w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300" htmlFor="media-type">
                Format
              </label>
              <select
                id="media-type"
                value={type}
                onChange={(e) => setType(e.target.value as 'movie' | 'series')}
                className="w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-sm text-white focus:border-[#E11D48] focus:outline-none"
              >
                <option value="movie">Film</option>
                <option value="series">Série / Animé</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300" htmlFor="media-genre">
                Genre
              </label>
              <select
                id="media-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-sm text-white focus:border-[#E11D48] focus:outline-none"
              >
                {GENRE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300" htmlFor="media-year">
                Année
              </label>
              <input
                id="media-year"
                type="number"
                min={1900}
                max={2035}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="font-mono w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-sm tabular-nums text-white focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-xs font-medium text-zinc-300"
                htmlFor="media-duration"
              >
                Durée (minutes)
              </label>
              <input
                id="media-duration"
                type="number"
                min={1}
                max={999}
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="font-mono w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-sm tabular-nums text-white focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                className="mb-1.5 block text-xs font-medium text-zinc-300"
                htmlFor="media-director"
              >
                Réalisateur / Studio
              </label>
              <input
                id="media-director"
                type="text"
                maxLength={100}
                value={director}
                onChange={(e) => setDirector(e.target.value)}
                placeholder="Nom du studio ou réalisateur"
                className="w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <span className="mb-2 block text-xs font-medium text-zinc-300">
                Versions disponibles
              </span>
              <div className="flex flex-wrap gap-2">
                {(['VF', 'VO', 'VOSTFR'] as LanguageVersion[]).map((v) => {
                  const active = versions.includes(v);
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => toggleVersion(v)}
                      className={`cursor-pointer rounded-md border px-4 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                          : 'border-zinc-800 bg-[#141418] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-zinc-300" htmlFor="media-vo">
                URL flux vidéo principal (VO · HTTPS) *
              </label>
              <input
                id="media-vo"
                type="url"
                required
                maxLength={1000}
                value={streamUrlVo}
                onChange={(e) => setStreamUrlVo(e.target.value)}
                placeholder="https://exemple.com/video-vo.mp4 ou .m3u8"
                className="font-mono w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-zinc-300" htmlFor="media-vf">
                URL flux vidéo VF (optionnel · HTTPS)
              </label>
              <input
                id="media-vf"
                type="url"
                maxLength={1000}
                value={streamUrlVf}
                onChange={(e) => setStreamUrlVf(e.target.value)}
                placeholder="https://exemple.com/video-vf.mp4 ou .m3u8"
                className="font-mono w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300" htmlFor="media-sub">
                Sous-titres FR (.vtt, optionnel)
              </label>
              <input
                id="media-sub"
                type="url"
                maxLength={1000}
                value={subtitleFrUrl}
                onChange={(e) => setSubtitleFrUrl(e.target.value)}
                placeholder="https://exemple.com/fr.vtt"
                className="font-mono w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-xs font-medium text-zinc-300"
                htmlFor="media-poster"
              >
                Affiche HTTPS (optionnel)
              </label>
              <input
                id="media-poster"
                type="url"
                maxLength={1000}
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="https://exemple.com/affiche.jpg"
                className="font-mono w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                className="mb-1.5 block text-xs font-medium text-zinc-300"
                htmlFor="media-synopsis"
              >
                Synopsis
              </label>
              <textarea
                id="media-synopsis"
                rows={3}
                maxLength={1200}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Résumé court du film ou de la série..."
                className="w-full rounded-md border border-zinc-800 bg-[#141418] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-md border border-red-900/70 bg-red-950/40 px-4 py-3 text-xs text-red-200">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-md border border-emerald-900/70 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
              {success}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded-md bg-[#E11D48] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60"
            >
              {submitting ? 'Enregistrement…' : 'Enregistrer le titre'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="cursor-pointer rounded-md border border-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-900"
            >
              Retour au catalogue
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
