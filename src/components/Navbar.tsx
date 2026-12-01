import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Menu,
  Search,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RouteId } from '../types/zanfest';

interface NavbarProps {
  currentRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  onOpenSearch: () => void;
}

const EXPLORE_LINKS: Array<{ id: RouteId; label: string; desc: string }> = [
  { id: 'creator-toolkit', label: 'Creator Toolkit', desc: 'Idea & caption generators plus editing guides' },
  { id: 'skill-quest', label: 'Skill Quest', desc: 'Interactive challenges with progress tracking' },
  { id: 'productivity', label: 'Productivity Zone', desc: 'Study planner, tasks, goals, word counter & calculators' },
  { id: 'showcase', label: 'Creator Showcase', desc: 'Curated community portfolios & moderated submissions' },
  { id: 'weekly-drop', label: 'The Weekly Drop', desc: 'Five handpicked discoveries every issue' },
  { id: 'about', label: 'About ZanFest', desc: 'Editorial philosophy and curation standards' },
  { id: 'contact', label: 'Contact', desc: 'Reach the editorial desk or report a broken link' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  onOpenSearch,
}) => {
  const { profile, openAuthModal } = useAuth();
  const [exploreOpen, setExploreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setExploreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const go = (route: RouteId) => {
    onNavigate(route);
    setExploreOpen(false);
    setMobileOpen(false);
  };

  const isExploreActive = EXPLORE_LINKS.some((l) => l.id === currentRoute);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E6E4EE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('home');
          }}
          className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-[#111019] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-600 focus-visible:outline-offset-4"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M4 5L12 3L20 5L12 21L4 5Z" fill="#6D28D9" />
            <path d="M12 3L20 5L12 13V3Z" fill="#111019" />
          </svg>
          <span>ZanFest</span>
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B485E]"
        >
          {(
            [
              { id: 'radar', label: 'Radar' },
              { id: 'ai-hub', label: 'AI Hub' },
              { id: 'gaming', label: 'Gaming' },
              { id: 'tech', label: 'Tech' },
            ] as Array<{ id: RouteId; label: string }>
          ).map((item) => {
            const active = currentRoute === item.id;
            return (
              <a
                key={item.id}
                href={`/${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(item.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'text-[#111019] border-violet-600'
                    : 'border-transparent hover:text-[#111019] hover:border-[#D4D0E2]'
                }`}
              >
                {item.label}
              </a>
            );
          })}

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setExploreOpen((v) => !v)}
              aria-expanded={exploreOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isExploreActive || exploreOpen
                  ? 'text-[#111019] border-violet-600'
                  : 'border-transparent hover:text-[#111019] hover:border-[#D4D0E2]'
              }`}
            >
              <span>Explore</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  exploreOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {exploreOpen && (
              <div
                role="menu"
                className="absolute right-0 lg:left-0 mt-3 w-80 bg-white border border-[#E6E4EE] shadow-lg p-2 z-50"
              >
                {EXPLORE_LINKS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => go(item.id)}
                    className={`w-full text-left px-3 py-2.5 transition-colors block ${
                      currentRoute === item.id
                        ? 'bg-[#F3F2F7] text-violet-700'
                        : 'hover:bg-[#FAFAFC] text-[#111019]'
                    }`}
                  >
                    <div className="text-sm font-medium">{item.label}</div>
                    <div className="text-xs text-[#6B6780] mt-0.5">{item.desc}</div>
                  </button>
                ))}
                {profile?.role === 'admin' && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => go('admin')}
                    className="w-full text-left px-3 py-2.5 mt-1 border-t border-[#E6E4EE] hover:bg-[#FAFAFC] text-violet-700 flex items-center gap-2 text-sm font-medium"
                  >
                    <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Admin Console</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Search & Account CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open global search"
            className="inline-flex items-center justify-center w-10 h-10 text-[#4B485E] hover:text-[#111019] hover:bg-[#F3F2F7] transition-colors focus-visible:outline-2 focus-visible:outline-violet-600"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          {profile ? (
            <button
              type="button"
              onClick={() => go(profile.role === 'admin' && currentRoute === 'dashboard' ? 'admin' : 'dashboard')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#111019] text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="max-w-[120px] truncate">{profile.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-medium bg-[#111019] text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#111019] hover:bg-[#F3F2F7] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E6E4EE] bg-white px-4 py-5 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-1.5 mb-4">
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'radar', label: 'ZanFest Radar' },
                { id: 'ai-hub', label: 'AI Discovery Hub' },
                { id: 'gaming', label: 'Gaming Universe' },
                { id: 'tech', label: 'Tech Arena' },
                { id: 'creator-toolkit', label: 'Creator Toolkit' },
                { id: 'skill-quest', label: 'Skill Quest' },
                { id: 'productivity', label: 'Productivity Zone' },
                { id: 'showcase', label: 'Creator Showcase' },
                { id: 'weekly-drop', label: 'The Weekly Drop' },
                { id: 'about', label: 'About' },
                { id: 'contact', label: 'Contact' },
              ] as Array<{ id: RouteId; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`text-left px-3 py-2.5 text-sm font-medium transition-colors ${
                  currentRoute === item.id
                    ? 'bg-[#F3F2F7] text-violet-700'
                    : 'text-[#111019] hover:bg-[#FAFAFC]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-[#E6E4EE] flex flex-wrap gap-2">
            {profile ? (
              <>
                <button
                  type="button"
                  onClick={() => go('dashboard')}
                  className="flex-1 px-4 py-2.5 bg-[#111019] text-white text-sm font-medium text-center"
                >
                  Dashboard
                </button>
                {profile.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => go('admin')}
                    className="flex-1 px-4 py-2.5 bg-violet-700 text-white text-sm font-medium text-center"
                  >
                    Admin Console
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal();
                }}
                className="w-full px-4 py-2.5 bg-[#111019] text-white text-sm font-medium"
              >
                Sign In to ZanFest
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
