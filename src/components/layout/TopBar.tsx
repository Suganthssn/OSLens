import React from 'react';
import { Search } from 'lucide-react';
import type { Route } from '../../lib/router';
import { useProgressStore } from '../../store/useProgressStore';

interface TopBarProps {
  route: Route;
  onNavigate: (next: Route) => void;
  onOpenSearch: () => void;
}

const CENTER_LINKS: Array<{ page: 'academic' | 'interview' | 'papers' | 'practice'; label: string }> = [
  { page: 'academic', label: 'Academic' },
  { page: 'interview', label: 'Interview' },
  { page: 'papers', label: 'UCS2402 Papers' },
  { page: 'practice', label: 'Practice' },
];

export const TopBar: React.FC<TopBarProps> = ({ route, onNavigate, onOpenSearch }) => {
  const xp = useProgressStore((s) => s.xp);

  const isActive = (page: string) =>
    route.page === page || (route.page === 'level' && page === 'academic');

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        {/* Left: Brand */}
        <button
          onClick={() => onNavigate({ page: 'home' })}
          className="font-display text-[17px] font-bold tracking-[-0.03em] text-[#0A0A0A] rounded-md px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A] shrink-0"
          aria-label="OSLens home"
        >
          OSLens
        </button>

        {/* Center: Primary navigation */}
        <nav
          className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5 overflow-x-auto"
          aria-label="Primary navigation"
        >
          {CENTER_LINKS.map((link) => {
            const active = isActive(link.page);
            return (
              <button
                key={link.page}
                onClick={() => onNavigate({ page: link.page })}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full px-2.5 sm:px-3.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A] ${
                  active
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Search, XP indicator, Notes */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={onOpenSearch}
            aria-label="Open search (Ctrl+K)"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs text-[#52525B] transition-colors hover:border-[#0A0A0A] hover:text-[#0A0A0A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A]"
          >
            <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden md:inline font-mono text-[10px]">Ctrl+K</span>
          </button>
          {xp > 0 && (
            <span
              className="hidden lg:inline-flex items-center rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#0A0A0A]"
              aria-label={`${xp} experience points`}
            >
              {xp} XP
            </span>
          )}
          <button
            onClick={() => onNavigate({ page: 'notes' })}
            aria-current={route.page === 'notes' ? 'page' : undefined}
            className={`rounded-full px-3 sm:px-3.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A] ${
              route.page === 'notes'
                ? 'bg-[#0A0A0A] text-white'
                : 'text-[#52525B] hover:text-[#0A0A0A] hover:bg-[#F8F9FA]'
            }`}
          >
            Notes
          </button>
        </div>
      </div>
    </header>
  );
};
