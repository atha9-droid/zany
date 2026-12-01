import React from 'react';
import { RouteId } from '../types/zanfest';

interface FooterProps {
  onNavigate: (route: RouteId) => void;
  onOpenSearch: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenSearch }) => {
  const linkClass =
    'text-sm text-[#A6A2BA] hover:text-white transition-colors text-left';

  return (
    <footer className="bg-[#111019] text-[#F5F4FA] border-t border-[#232032] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#232032]">
          <div>
            <div className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-white mb-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 5L12 3L20 5L12 21L4 5Z" fill="#7C3AED" />
                <path d="M12 3L20 5L12 13V3Z" fill="#FFFFFF" />
              </svg>
              <span>ZanFest</span>
            </div>
            <p className="text-sm text-[#A6A2BA] leading-relaxed max-w-xs">
              Explore. Create. Elevate. Curated digital discovery across AI tools, technology,
              gaming, creator workflows, and hands-on skill quests.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-violet-300 mb-4">
              Discovery
            </h2>
            <ul className="space-y-2.5">
              <li>
                <button type="button" onClick={() => onNavigate('radar')} className={linkClass}>
                  ZanFest Radar
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('ai-hub')} className={linkClass}>
                  AI Discovery Hub
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('gaming')} className={linkClass}>
                  Gaming Universe
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('tech')} className={linkClass}>
                  Tech Arena
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('weekly-drop')} className={linkClass}>
                  The Weekly Drop
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-violet-300 mb-4">
              Create &amp; Learn
            </h2>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('creator-toolkit')}
                  className={linkClass}
                >
                  Creator Toolkit
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('skill-quest')}
                  className={linkClass}
                >
                  Skill Quest
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('productivity')}
                  className={linkClass}
                >
                  Productivity Zone
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('showcase')} className={linkClass}>
                  Creator Showcase
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenSearch} className={linkClass}>
                  Global Search
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-violet-300 mb-4">
              Platform
            </h2>
            <ul className="space-y-2.5">
              <li>
                <button type="button" onClick={() => onNavigate('about')} className={linkClass}>
                  About ZanFest
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className={linkClass}>
                  Contact Editorial
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('dashboard')} className={linkClass}>
                  Member Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('admin')} className={linkClass}>
                  Admin Console
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#7E7994]">
          <p>&copy; {new Date().getFullYear()} ZanFest. Curated editorial discovery platform.</p>
          <p>Explore. Create. Elevate.</p>
        </div>
      </div>
    </footer>
  );
};
