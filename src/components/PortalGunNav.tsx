import { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppPage } from '../types';

const PORTAL_DESTINATIONS: { page: AppPage; label: string; code: string }[] = [
  { page: 'community', label: 'Community', code: 'C-137' },
  { page: 'playground', label: 'Code Playground', code: 'JS-99' },
  { page: 'resources', label: 'Resource Library', code: 'LIB-4' },
  { page: 'ai-assistant', label: 'AI Assistant', code: 'AI-G4' },
  { page: 'studio', label: 'Creator Studio', code: 'STD-1' },
  { page: 'academy', label: 'HTML Academy', code: 'EDU-1' },
];

export function PortalGunNav() {
  const { page, user, navigate } = useAuth();
  const [open, setOpen] = useState(false);

  const handleWarp = (target: AppPage) => {
    setOpen(false);
    if (target === 'studio' && !user) {
      navigate('login');
      return;
    }
    navigate(target);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {open && (
        <div className="mb-2.5 w-60 rounded-2xl glass-panel border-emerald-400/35 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-emerald-400/20 bg-emerald-950/35">
            <div className="flex items-center gap-2">
              <span className="relative w-6 h-6 rounded-full flex items-center justify-center">
                <span className="absolute inset-0 rounded-full border-2 border-dashed border-emerald-400 animate-portal-spin" />
                <span className="w-3 h-3 rounded-full bg-emerald-400/80 blur-[1px]" />
              </span>
              <span className="text-xs font-semibold text-emerald-300">
                Portal Jump
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-violet-300/70 hover:text-white cursor-pointer"
              aria-label="Close portal menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2 space-y-1">
            {PORTAL_DESTINATIONS.map((dest) => {
              const active = page === dest.page;
              return (
                <button
                  key={dest.page}
                  type="button"
                  onClick={() => handleWarp(dest.page)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                      : 'text-violet-100 hover:bg-emerald-500/10'
                  }`}
                >
                  <span>{dest.label}</span>
                  <span className="font-mono-tabular text-[10px] text-emerald-400/75">
                    {dest.code}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full glass-panel border-emerald-400/40 text-emerald-300 hover:border-emerald-400/70 transition-transform duration-150 hover:scale-[1.03] cursor-pointer"
        aria-label="Rick and Morty Portal Gun Navigation"
      >
        <span className="relative w-7 h-7 rounded-full overflow-hidden flex items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-dashed border-emerald-400 animate-portal-spin" />
          <img
            src="/gallery/Rick%20and%20Morty%20HQ%20Resource%2C%20Rick%20and%20Morty%2C%20%20png.jpg"
            alt="Portal Gun"
            referrerPolicy="no-referrer"
            className="w-5 h-5 rounded-full object-cover"
          />
        </span>
        <span className="text-xs font-medium whitespace-nowrap">Portal</span>
      </button>
    </div>
  );
}
