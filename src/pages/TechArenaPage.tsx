import React, { useEffect, useState } from 'react';
import { Bookmark, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Article, Category } from '../types/zanfest';
import { SafeImage } from '../components/SafeImage';

interface TechArenaPageProps {
  categories: Category[];
  isBookmarked: (type: string, id: string) => boolean;
  onToggleBookmark: (type: 'article', id: string) => void;
  onOpenArticle: (article: Article) => void;
}

const HARDWARE_TIERS = [
  {
    profile: 'Students & Everyday Study',
    ram: '16 GB unified / DDR5',
    storage: '512 GB NVMe SSD',
    display: '13–14" IPS, 100% sRGB, 350+ nits',
    notes: 'Prioritize quiet battery life (10h+ rated) and reliable keyboard travel over discrete GPU.',
  },
  {
    profile: 'Developers & Full-Stack Builders',
    ram: '24–32 GB',
    storage: '1 TB NVMe SSD',
    display: '14–16" high-DPI matte/anti-glare',
    notes: 'Extra RAM prevents swap throttling when running Docker containers, IDEs, and browser suites together.',
  },
  {
    profile: 'Video Editors & 3D Creators',
    ram: '32–64 GB',
    storage: '1–2 TB fast Gen4 NVMe',
    display: 'Color-calibrated DCI-P3 panel',
    notes: 'Focus on hardware media encoders (ProRes/AV1/HEVC), sustained cooling, and 12 GB+ GPU VRAM.',
  },
];

export const TechArenaPage: React.FC<TechArenaPageProps> = ({
  categories,
  isBookmarked,
  onToggleBookmark,
  onOpenArticle,
}) => {
  const techCategories = categories.filter((c) => c.section === 'tech');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ section: 'tech' });
        if (selectedCategory !== 'all') params.set('categoryId', selectedCategory);
        if (query.trim()) params.set('q', query.trim());
        const rows = await apiFetch<Article[]>(`/api/articles?${params}`);
        if (!cancelled) setArticles(rows);
      } catch (err) {
        console.error('Tech Arena load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const timer = setTimeout(load, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedCategory, query]);

  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <p className="text-xs font-mono text-violet-700 mb-2">
            Hardware · Software · Diagnostics
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
            Tech Arena
          </h1>
          <p className="text-base text-[#4B485E] leading-relaxed max-w-2xl">
            Laptop buying frameworks, PC hardware explainers, dependable software recommendations,
            side-by-side comparisons, and methodical troubleshooting guides.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="aspect-[16/9] overflow-hidden border border-[#E6E4EE] bg-[#F3F2F7]">
            <SafeImage
              src="/src/assets/images/tech_arena_hardware_1796066573122.jpg"
              alt="Minimalist graphite laptop, mechanical keyboard, and engineering notebook"
              label="Tech Arena"
            />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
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
            All Tech Guides
          </button>
          {techCategories.map((cat) => (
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

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[#8A869E] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="tech-search" className="sr-only">
            Search Tech Arena
          </label>
          <input
            id="tech-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides, hardware, DNS..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#D9D6E6] text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-[#EFEFF5] animate-pulse" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="bg-white border border-[#E6E4EE] p-12 text-center mb-14">
          <p className="text-base font-medium text-[#111019]">No Tech Arena guides match this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
          {articles.map((article) => (
            <article
              key={article.id}
              className="bg-white border border-[#E6E4EE] p-6 flex flex-col justify-between"
            >
              <div>
                <div className="text-xs text-[#6B6780] mb-2">
                  <span>{catMap.get(article.categoryId || '') || 'Technology'}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{article.readTimeMinutes} min read</span>
                </div>
                <h2 className="text-xl font-display font-semibold text-[#111019] leading-snug mb-3">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(article)}
                    className="text-left hover:text-violet-700 transition-colors"
                  >
                    {article.title}
                  </button>
                </h2>
                <p className="text-sm text-[#4B485E] leading-relaxed mb-5">{article.excerpt}</p>
              </div>
              <div className="pt-4 border-t border-[#EFEFF5] flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => onOpenArticle(article)}
                  className="font-semibold text-violet-700 hover:text-violet-900"
                >
                  Read Full Guide
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBookmark('article', article.id)}
                  aria-label={`Bookmark ${article.title}`}
                  className={`inline-flex items-center gap-1 ${
                    isBookmarked('article', article.id)
                      ? 'text-violet-700 font-medium'
                      : 'text-[#6B6780] hover:text-[#111019]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{isBookmarked('article', article.id) ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Laptop & Workstation Baseline Comparison Table */}
      <section className="bg-white border border-[#E6E4EE] p-6 sm:p-8">
        <p className="text-xs font-mono text-violet-700 mb-1">Reference Matrix</p>
        <h2 className="text-2xl font-display font-semibold text-[#111019] mb-2">
          2026 Practical Laptop Spec Baselines
        </h2>
        <p className="text-sm text-[#4B485E] mb-6 max-w-2xl">
          Editorial baseline guidance comparing memory, storage, and display priorities across three
          common workflows.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E6E4EE] text-xs font-mono uppercase text-[#6B6780]">
                <th className="py-3 pr-4 font-medium">Workflow Profile</th>
                <th className="py-3 pr-4 font-medium">Memory</th>
                <th className="py-3 pr-4 font-medium">Storage</th>
                <th className="py-3 pr-4 font-medium">Display Priority</th>
                <th className="py-3 font-medium">Buying Guidance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFF5]">
              {HARDWARE_TIERS.map((tier) => (
                <tr key={tier.profile} className="align-top">
                  <td className="py-4 pr-4 font-semibold text-[#111019] whitespace-nowrap">
                    {tier.profile}
                  </td>
                  <td className="py-4 pr-4 font-mono text-xs text-[#111019] tabular-nums whitespace-nowrap">
                    {tier.ram}
                  </td>
                  <td className="py-4 pr-4 font-mono text-xs text-[#4B485E] tabular-nums whitespace-nowrap">
                    {tier.storage}
                  </td>
                  <td className="py-4 pr-4 text-xs text-[#4B485E]">{tier.display}</td>
                  <td className="py-4 text-xs text-[#4B485E] leading-relaxed">{tier.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
