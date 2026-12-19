import { useEffect, useState } from 'react';
import { ExternalLink, Plus, X } from 'lucide-react';
import { LEGAL_PROVIDERS } from '../lib/archiveApi';
import type { LegalProviderInfo } from '../types/media';

interface ProvidersModalProps {
  onClose: () => void;
  onOpenAdd: () => void;
}

type ProviderFilter = 'ALL' | LegalProviderInfo['category'];

export function ProvidersModal({ onClose, onOpenAdd }: ProvidersModalProps) {
  const [filter, setFilter] = useState<ProviderFilter>('ALL');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = LEGAL_PROVIDERS.filter((p) => filter === 'ALL' || p.category === filter);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Fournisseurs légaux VF et VO"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cinema-scroll relative max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-zinc-800 bg-[#111115] p-6 shadow-2xl md:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-5 right-5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-zinc-900 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-2 pr-10">
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">
            Fournisseurs officiels VF & VO
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
            cabrinomovie intègre en direct les films, séries et animés libres de droits d’Internet
            Archive ainsi que le guide complet des mangas et animés. Pour les sorties commerciales
            récentes en VF et VOSTFR et le mode hors ligne officiel, accédez aux plateformes
            ci-dessous ou importez vos propres sources légales (MP4 / M3U).
          </p>
        </div>

        {/* Category filter tabs */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
          <div className="flex flex-wrap items-center gap-1 rounded-md border border-zinc-800 bg-[#0A0A0C] p-1">
            {(['ALL', 'Films & Séries', 'Animés', 'Archives publiques'] as ProviderFilter[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    filter === cat ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat === 'ALL' ? 'Tous' : cat}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdd();
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-md bg-[#E11D48] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#BE123C]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Ajouter source / M3U</span>
          </button>
        </div>

        {/* Provider grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {filtered.map((provider) => (
            <div
              key={provider.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-zinc-800/80 bg-[#141418] p-5 transition-colors hover:border-zinc-700"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-base font-semibold text-white">
                    {provider.name}
                  </h3>
                  <span className="shrink-0 text-[11px] font-medium text-zinc-400">
                    {provider.access}
                  </span>
                </div>
                <p className="text-xs text-zinc-300">
                  {provider.category} · {provider.versions}
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">{provider.description}</p>
              </div>
              <a
                href={provider.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#FB7185] transition-colors hover:text-white"
              >
                <span>Ouvrir {provider.name}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
