import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  CustomMediaInput,
  LanguageVersion,
  MediaItem,
  PlaybackProgressRecord,
  SubtitleLang,
  UserPreferences,
} from '../types/media';

const LOCAL_PROGRESS_KEY = 'cinebox_local_progress_v1';
const LOCAL_WATCHLIST_KEY = 'cinebox_local_watchlist_v1';

function readLocalProgress(): Record<string, PlaybackProgressRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, PlaybackProgressRecord>;
  } catch {
    return {};
  }
}

function writeLocalProgress(map: Record<string, PlaybackProgressRecord>) {
  try {
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function readLocalWatchlist(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeLocalWatchlist(ids: string[]) {
  try {
    localStorage.setItem(LOCAL_WATCHLIST_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `item-${Date.now()}`;
}

export function useUserData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [watchlistIds, setWatchlistIds] = useState<string[]>(() => readLocalWatchlist());
  const [progressMap, setProgressMap] = useState<Record<string, PlaybackProgressRecord>>(() =>
    readLocalProgress()
  );
  const [customItems, setCustomItems] = useState<MediaItem[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>({
    displayName: 'Spectateur',
    preferredVersion: 'VF',
    preferredSubtitle: 'fr',
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load user's Firestore data once authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setCustomItems([]);
      setWatchlistIds(readLocalWatchlist());
      setProgressMap(readLocalProgress());
      return;
    }

    const uid = user.uid;
    let cancelled = false;

    async function hydrateUser() {
      setLoadingData(true);
      try {
        // 1. User preferences
        const profilePath = `users/${uid}`;
        const profileRef = doc(db, 'users', uid);
        let profileSnap;
        try {
          profileSnap = await getDoc(profileRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, profilePath);
        }

        if (!cancelled) {
          if (profileSnap.exists()) {
            const data = profileSnap.data();
            setPreferences({
              displayName: String(data.displayName || user?.displayName || 'Spectateur'),
              preferredVersion: (data.preferredVersion as LanguageVersion) || 'VF',
              preferredSubtitle: (data.preferredSubtitle as SubtitleLang) || 'fr',
            });
          } else {
            const initialName = (user?.displayName || user?.email?.split('@')[0] || 'Spectateur').slice(0, 80);
            try {
              await setDoc(profileRef, {
                uid,
                displayName: initialName,
                preferredVersion: 'VF',
                preferredSubtitle: 'fr',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              setPreferences({
                displayName: initialName,
                preferredVersion: 'VF',
                preferredSubtitle: 'fr',
              });
            } catch (error) {
              handleFirestoreError(error, OperationType.CREATE, profilePath);
            }
          }
        }

        // 2. Watchlist
        const watchlistPath = `users/${uid}/watchlist`;
        let watchlistSnap;
        try {
          watchlistSnap = await getDocs(
            query(
              collection(db, 'users', uid, 'watchlist'),
              where('userId', '==', uid),
              limit(100)
            )
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, watchlistPath);
        }
        if (!cancelled) {
          const ids = watchlistSnap.docs.map((d) => String(d.data().mediaId || d.id));
          setWatchlistIds(ids);
        }

        // 3. Playback progress
        const progressPath = `users/${uid}/progress`;
        let progressSnap;
        try {
          progressSnap = await getDocs(
            query(
              collection(db, 'users', uid, 'progress'),
              where('userId', '==', uid),
              limit(100)
            )
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, progressPath);
        }
        if (!cancelled) {
          const nextMap: Record<string, PlaybackProgressRecord> = {};
          progressSnap.docs.forEach((d) => {
            const data = d.data();
            const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
            nextMap[String(data.mediaId || d.id)] = {
              mediaId: String(data.mediaId || d.id),
              episodeId: data.episodeId ? String(data.episodeId) : undefined,
              positionSec: Number(data.positionSec || 0),
              durationSec: Number(data.durationSec || 0),
              version: (data.version as LanguageVersion) || 'VF',
              subtitle: (data.subtitle as SubtitleLang) || 'fr',
              completed: Boolean(data.completed),
              updatedAtMs: updatedAt,
            };
          });
          setProgressMap(nextMap);
        }

        // 4. Personal custom library
        const libraryPath = `users/${uid}/library`;
        let librarySnap;
        try {
          librarySnap = await getDocs(
            query(
              collection(db, 'users', uid, 'library'),
              where('userId', '==', uid),
              limit(100)
            )
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, libraryPath);
        }
        if (!cancelled) {
          const loaded: MediaItem[] = librarySnap.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              title: String(data.title || 'Sans titre'),
              synopsis: String(data.synopsis || ''),
              type: data.type === 'series' ? 'series' : 'movie',
              genre: String(data.genre || 'Drame'),
              year: Number(data.year || 2025),
              durationMin: Number(data.durationMin || 90),
              rating: 'Perso',
              quality: String(data.streamUrlVo || '').includes('.m3u8') ? '1080p HD' : '1080p HD',
              director: String(data.director || 'Bibliothèque personnelle'),
              cast: ['Ajouté par vous'],
              versions: Array.isArray(data.versions)
                ? (data.versions as LanguageVersion[])
                : ['VO'],
              posterUrl: data.posterUrl ? String(data.posterUrl) : undefined,
              backdropUrl: data.posterUrl ? String(data.posterUrl) : undefined,
              accentHex: String(data.accentHex || '#E11D48'),
              posterPattern: 'horizon',
              streamUrlVo: String(data.streamUrlVo || ''),
              streamUrlVf: data.streamUrlVf ? String(data.streamUrlVf) : undefined,
              isHls: String(data.streamUrlVo || '').toLowerCase().includes('.m3u8'),
              subtitleFrUrl: data.subtitleFrUrl ? String(data.subtitleFrUrl) : undefined,
              isCustom: true,
              licenseLabel: 'Source personnelle ajoutée par l’utilisateur',
            };
          });
          setCustomItems(loaded);
        }
      } catch (err) {
        console.error('Erreur de chargement cabrinomovie:', err);
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    void hydrateUser();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const toggleWatchlist = useCallback(
    async (item: MediaItem) => {
      const exists = watchlistIds.includes(item.id);
      const next = exists
        ? watchlistIds.filter((id) => id !== item.id)
        : [item.id, ...watchlistIds];

      setWatchlistIds(next);

      if (!user) {
        writeLocalWatchlist(next);
        return;
      }

      const safeId = sanitizeId(item.id);
      const itemPath = `users/${user.uid}/watchlist/${safeId}`;
      const docRef = doc(db, 'users', user.uid, 'watchlist', safeId);

      try {
        if (exists) {
          await deleteDoc(docRef);
        } else {
          await setDoc(docRef, {
            userId: user.uid,
            mediaId: safeId,
            title: item.title.slice(0, 160),
            addedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        setWatchlistIds(watchlistIds);
        handleFirestoreError(
          error,
          exists ? OperationType.DELETE : OperationType.CREATE,
          itemPath
        );
      }
    },
    [user, watchlistIds]
  );

  const saveProgress = useCallback(
    async (record: Omit<PlaybackProgressRecord, 'updatedAtMs'>) => {
      const safeId = sanitizeId(record.mediaId);
      const fullRecord: PlaybackProgressRecord = {
        ...record,
        mediaId: safeId,
        positionSec: Math.max(0, Math.min(86400, Math.floor(record.positionSec))),
        durationSec: Math.max(0, Math.min(86400, Math.floor(record.durationSec))),
        updatedAtMs: Date.now(),
      };

      setProgressMap((prev) => {
        const next = { ...prev, [safeId]: fullRecord };
        if (!user) writeLocalProgress(next);
        return next;
      });

      if (!user) return;

      const progressPath = `users/${user.uid}/progress/${safeId}`;
      const docRef = doc(db, 'users', user.uid, 'progress', safeId);
      const payload: Record<string, unknown> = {
        userId: user.uid,
        mediaId: safeId,
        positionSec: fullRecord.positionSec,
        durationSec: fullRecord.durationSec,
        version: fullRecord.version,
        subtitle: fullRecord.subtitle,
        completed: fullRecord.completed,
        updatedAt: serverTimestamp(),
      };
      if (fullRecord.episodeId) {
        payload.episodeId = fullRecord.episodeId.slice(0, 64);
      }

      try {
        await setDoc(docRef, payload, { merge: false });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, progressPath);
      }
    },
    [user]
  );

  const addCustomMedia = useCallback(
    async (input: CustomMediaInput): Promise<MediaItem> => {
      if (!user) {
        throw new Error('Connectez-vous avec Google pour enregistrer un titre dans votre bibliothèque.');
      }

      const id = sanitizeId(
        `perso-${input.title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 40)}-${Date.now().toString(36)}`
      );

      const safeVersions: LanguageVersion[] =
        input.versions.length > 0 ? input.versions.slice(0, 3) : ['VO'];
      const payload: Record<string, unknown> = {
        userId: user.uid,
        id,
        title: input.title.trim().slice(0, 160),
        synopsis: input.synopsis.trim().slice(0, 1200),
        type: input.type,
        genre: input.genre.trim().slice(0, 40) || 'Drame',
        year: Math.max(1900, Math.min(2035, Math.round(input.year))),
        durationMin: Math.max(1, Math.min(999, Math.round(input.durationMin))),
        director: input.director.trim().slice(0, 100) || 'Indépendant',
        versions: safeVersions,
        streamUrlVo: input.streamUrlVo.trim().slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (input.streamUrlVf?.trim()) {
        payload.streamUrlVf = input.streamUrlVf.trim().slice(0, 1000);
      }
      if (input.subtitleFrUrl?.trim()) {
        payload.subtitleFrUrl = input.subtitleFrUrl.trim().slice(0, 1000);
      }
      if (input.posterUrl?.trim()) {
        payload.posterUrl = input.posterUrl.trim().slice(0, 1000);
      }
      if (input.accentHex?.trim()) {
        payload.accentHex = input.accentHex.trim().slice(0, 10);
      }

      const itemPath = `users/${user.uid}/library/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'library', id), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, itemPath);
      }

      const newItem: MediaItem = {
        id,
        title: String(payload.title),
        synopsis: String(payload.synopsis),
        type: input.type,
        genre: String(payload.genre),
        year: Number(payload.year),
        durationMin: Number(payload.durationMin),
        rating: 'Perso',
        quality: '1080p HD',
        director: String(payload.director),
        cast: ['Ajouté par vous'],
        versions: safeVersions,
        posterUrl: input.posterUrl?.trim() || undefined,
        backdropUrl: input.posterUrl?.trim() || undefined,
        accentHex: input.accentHex?.trim() || '#E11D48',
        posterPattern: 'horizon',
        streamUrlVo: String(payload.streamUrlVo),
        streamUrlVf: input.streamUrlVf?.trim() || undefined,
        isHls: String(payload.streamUrlVo).toLowerCase().includes('.m3u8'),
        subtitleFrUrl: input.subtitleFrUrl?.trim() || undefined,
        isCustom: true,
        licenseLabel: 'Source personnelle ajoutée par l’utilisateur',
      };

      setCustomItems((prev) => [newItem, ...prev]);
      return newItem;
    },
    [user]
  );

  const deleteCustomMedia = useCallback(
    async (id: string) => {
      if (!user) return;
      const safeId = sanitizeId(id);
      const itemPath = `users/${user.uid}/library/${safeId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'library', safeId));
        setCustomItems((prev) => prev.filter((item) => item.id !== safeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, itemPath);
      }
    },
    [user]
  );

  return {
    user,
    authReady,
    loadingData,
    preferences,
    watchlistIds,
    progressMap,
    customItems,
    toggleWatchlist,
    saveProgress,
    addCustomMedia,
    deleteCustomMedia,
  };
}
