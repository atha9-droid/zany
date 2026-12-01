import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, Check, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AiTool, Category } from '../types/zanfest';

interface AiHubPageProps {
  categories: Category[];
  isBookmarked: (type: string, id: string) => boolean;
  onToggleBookmark: (type: 'ai_tool', id: string) => void;
}

const PRICING_OPTIONS = ['all', 'Free', 'Freemium', 'Paid', 'Open Source'];

export const AiHubPage: React.FC<AiHubPageProps> = ({
  categories,
  isBookmarked,
  onToggleBookmark,
}) => {
  const aiCategories = categories.filter((c) => c.section === 'ai');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [pricing, setPricing] = useState('all');
  const [query, setQuery] = useState('');
  const [tools, setTools] = useState<AiTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (selectedCategory !== 'all') params.set('categoryId', selectedCategory);
        if (pricing !== 'all') params.set('pricing', pricing);
        if (query.trim()) params.set('q', query.trim());
        const rows = await apiFetch<AiTool[]>(`/api/ai-tools?${params}`);
        if (!cancelled) setTools(rows);
      } catch (err: any) {
        if (!cancelled) setError(err?.message || 'Unable to load AI Discovery Hub.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const timer = setTimeout(load, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedCategory, pricing, query]);

  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-8">
        <p className="text-xs font-mono text-violet-700 mb-2">Curated Directory</p>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
          AI Discovery Hub
        </h1>
        <p className="text-base text-[#4B485E] max-w-2xl leading-relaxed">
          Verified AI tools across writing, imaging, video, audio, coding, productivity, and
          education. Every listing links directly to its official destination with reviewed pricing
          classification.
        </p>
      </div>

      {/* Category & Pricing Filter Bar */}
      <div className="space-y-4 mb-8">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-[#111019] text-white'
                : 'bg-white border border-[#E6E4EE] text-[#4B485E] hover:text-[#111019]'
            }`}
          >
            All Categories
          </button>
          {aiCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-[#111019] text-white'
                  : 'bg-white border border-[#E6E4EE] text-[#4B485E] hover:text-[#111019]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-[#6B6780]">Pricing:</span>
            {PRICING_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setPricing(opt)}
                className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                  pricing === opt
                    ? 'bg-violet-700 text-white'
                    : 'text-[#4B485E] hover:bg-[#ECEAF4]'
                }`}
              >
                {opt === 'all' ? 'Any' : opt}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-[#8A869E] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="ai-hub-search" className="sr-only">
              Search AI tools
            </label>
            <input
              id="ai-hub-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search AI tools..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#D9D6E6] text-sm focus:border-violet-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-64 bg-[#EFEFF5] animate-pulse" />
          ))}
        </div>
      ) : tools.length === 0 ? (
        <div className="bg-white border border-[#E6E4EE] p-12 text-center">
          <p className="text-base font-medium text-[#111019] mb-1">No AI tools match this filter</p>
          <p className="text-sm text-[#6B6780]">Reset your category or pricing selection to view all tools.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tools.map((tool) => (
            <article
              key={tool.id}
              className="bg-white border border-[#E6E4EE] p-6 flex flex-col justify-between hover:border-[#C5BFD8] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#111019] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {tool.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-lg font-display font-semibold text-[#111019] leading-tight">
                        {tool.name}
                      </h2>
                      <div className="text-xs text-[#6B6780] mt-0.5">
                        <span>{catMap.get(tool.categoryId || '') || 'AI Tool'}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{tool.pricingType}</span>
                        {tool.featured && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="text-violet-700 font-medium">Featured</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark('ai_tool', tool.id)}
                    aria-label={`Bookmark ${tool.name}`}
                    className={`p-1.5 ${
                      isBookmarked('ai_tool', tool.id)
                        ? 'text-violet-700'
                        : 'text-[#8A869E] hover:text-[#111019]'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-[#4B485E] leading-relaxed mb-4">{tool.description}</p>

                {Array.isArray(tool.features) && tool.features.length > 0 && (
                  <ul className="space-y-1.5 mb-5">
                    {tool.features.slice(0, 4).map((feat, idx) => (
                      <li key={idx} className="text-xs text-[#353244] flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-violet-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-4 border-t border-[#EFEFF5] flex items-center justify-between text-xs">
                <span className="text-[#6B6780] tabular-nums">
                  Reviewed{' '}
                  {new Date(tool.verifiedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <a
                  href={tool.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-violet-700 hover:text-violet-900"
                >
                  <span>Visit Official Site</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
