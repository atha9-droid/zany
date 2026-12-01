import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { RouteId, SearchResult } from '../types/zanfest';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: RouteId) => void;
  onOpenArticleSlug: (slug: string) => void;
}

const FILTER_TYPES = [
  { id: 'all', label: 'All' },
  { id: 'article', label: 'Articles' },
  { id: 'ai_tool', label: 'AI Tools' },
  { id: 'game', label: 'Games' },
  { id: 'challenge', label: 'Skill Quests' },
  { id: 'project', label: 'Showcase' },
];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  onNavigate,
  onOpenArticleSlug,
}) => {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('relevance');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setError(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ q: trimmed, type, sort });
        const data = await apiFetch<{ results: SearchResult[] }>(`/api/search?${params}`);
        if (!cancelled) setResults(data.results || []);
      } catch (err: any) {
        if (!cancelled) setError(err?.message || 'Search failed.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, type, sort, open]);

  if (!open) return null;

  const handleSelect = (item: SearchResult) => {
    onClose();
    if (item.type === 'article' && item.slug) {
      onOpenArticleSlug(item.slug);
      return;
    }
    if (item.section === 'ai-hub') onNavigate('ai-hub');
    else if (item.section === 'gaming') onNavigate('gaming');
    else if (item.section === 'skill-quest') onNavigate('skill-quest');
    else if (item.section === 'showcase') onNavigate('showcase');
    else onNavigate('radar');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111019]/60 backdrop-blur-xs flex items-start justify-center p-4 sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
    >
      <div className="w-full max-w-2xl bg-white border border-[#E6E4EE] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E6E4EE]">
          <Search className="w-4 h-4 text-[#6B6780] shrink-0" aria-hidden="true" />
          <label htmlFor="global-search-input" className="sr-only">
            Search ZanFest
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles, AI tools, games, tech guides, and skill quests..."
            className="flex-1 text-sm text-[#111019] placeholder:text-[#8A869E] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close global search"
            className="w-8 h-8 inline-flex items-center justify-center text-[#6B6780] hover:text-[#111019]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-[#FAFAFC] border-b border-[#E6E4EE] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 flex-wrap">
            {FILTER_TYPES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setType(f.id)}
                className={`px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  type === f.id
                    ? 'bg-[#111019] text-white'
                    : 'text-[#4B485E] hover:bg-[#ECEAF4]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="search-sort" className="text-xs text-[#6B6780]">
              Sort
            </label>
            <select
              id="search-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs bg-white border border-[#D9D6E6] px-2 py-1 text-[#111019]"
            >
              <option value="relevance">Relevance</option>
              <option value="newest">Newest</option>
              <option value="title">Title A–Z</option>
            </select>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#EFEFF5]">
          {query.trim().length < 2 && (
            <div className="p-8 text-center">
              <p className="text-sm text-[#4B485E] mb-3">
                Type at least 2 characters to search across the ZanFest database.
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {['Claude', 'Laptop', 'Hades', 'Typography', 'VRAM'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3 py-1.5 text-xs bg-[#F3F2F7] text-[#111019] hover:bg-violet-100 transition-colors"
                  >
                    Try &ldquo;{term}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="p-6 space-y-3" aria-live="polite">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-[#F3F2F7] animate-pulse" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="p-6 text-sm text-red-700 bg-red-50">{error}</div>
          )}

          {!loading && !error && query.trim().length >= 2 && results.length === 0 && (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#111019] mb-1">
                No matches for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="text-xs text-[#6B6780]">
                Try broadening your filter to All or searching a shorter keyword.
              </p>
            </div>
          )}

          {!loading &&
            results.map((item) => (
              <div
                key={`${item.type}-${item.id}`}
                className="px-5 py-4 hover:bg-[#FAFAFC] flex items-start justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="text-left flex-1 min-w-0"
                >
                  <div className="text-xs text-[#6B6780] mb-1 capitalize">
                    {item.type.replace('_', ' ')} · {item.section.replace('-', ' ')}
                  </div>
                  <div className="text-sm font-semibold text-[#111019] truncate">
                    {item.title}
                  </div>
                  <p className="text-xs text-[#4B485E] line-clamp-2 mt-1">{item.subtitle}</p>
                </button>
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open official link for ${item.title}`}
                    className="shrink-0 p-2 text-[#6B6780] hover:text-violet-700"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
