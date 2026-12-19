import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, User as UserIcon } from 'lucide-react';
import type { NavSection } from '../types/media';

interface HeaderProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  scrolled: boolean;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'home', label: 'Accueil' },
  { id: 'movies', label: 'Films' },
  { id: 'series', label: 'Séries' },
  { id: 'anime', label: 'Mangas' },
  { id: 'watchlist', label: 'Ma liste' },
];

export function Header({
  activeSection,
  onNavigate,
  user,
  authReady,
  onSignIn,
  onSignOut,
  scrolled,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-40 transition-colors duration-200 ${
        scrolled
          ? 'border-b border-zinc-800/80 bg-[#0A0A0C]/95 backdrop-blur-md'
          : 'bg-gradient-to-b from-[#0A0A0C]/90 via-[#0A0A0C]/50 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-5 md:px-10">
        {/* Zone 1: Single display wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display shrink-0 cursor-pointer text-xl font-bold tracking-tight whitespace-nowrap text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0C]"
        >
          cabrinomovie
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative shrink-0 cursor-pointer py-1 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
                <span
                  className={`absolute right-0 -bottom-0.5 left-0 h-px bg-[#E11D48] transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action / profile button */}
        <div className="relative shrink-0" ref={menuRef}>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium whitespace-nowrap text-zinc-100 transition-colors hover:border-zinc-700 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-4 w-4 rounded-full object-cover"
                  />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-zinc-300" />
                )}
                <span className="max-w-[110px] truncate">
                  {user.displayName?.split(' ')[0] || 'Profil'}
                </span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-lg border border-zinc-800 bg-[#141418] p-2 shadow-2xl">
                  <div className="border-b border-zinc-800 px-3 py-2">
                    <p className="truncate text-xs font-medium text-zinc-100">
                      {user.displayName || 'Compte Google'}
                    </p>
                    <p className="truncate text-[11px] text-zinc-400">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Se déconnecter
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              disabled={!authReady}
              onClick={onSignIn}
              className="shrink-0 cursor-pointer rounded-md bg-[#E11D48] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors duration-150 hover:bg-[#BE123C] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0C]"
            >
              Connexion
            </button>
          )}
        </div>
      </div>

      {/* Compact single-line mobile nav */}
      <nav
        aria-label="Navigation mobile"
        className="cinema-scroll flex items-center gap-5 overflow-x-auto border-t border-zinc-800/60 bg-[#0A0A0C]/95 px-5 py-2 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`shrink-0 cursor-pointer text-xs font-medium whitespace-nowrap ${
                isActive ? 'text-white' : 'text-zinc-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
