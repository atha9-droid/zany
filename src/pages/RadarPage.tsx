import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Article, Category } from '../types/zanfest';
import { SafeImage } from '../components/SafeImage';

interface RadarPageProps {
  categories: Category[];
  isBookmarked: (type: string, id: string) => boolean;
  onToggleBookmark: (type: 'article', id: string) => void;
  onOpenArticle: (article: Article) => void;
}

export const RadarPage: React.FC<RadarPageProps> = ({
  categories,
  isBookmarked,
  onToggleBookmark,
  onOpenArticle,
}) => {
  const radarCategories = categories.filter((c) => c.section === 'radar');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ section: 'radar' });
        if (selectedCategory !== 'all') params.set('categoryId', selectedCategory);
        if (query.trim()) params.set('q', query.trim());
        const rows = await apiFetch<Article[]>(`/api/articles?${params}`);
        if (!cancelled) setArticles(rows);
      } catch (err: any) {
        if (!cancelled) setError(err?.message || 'Unable to load Radar discoveries.');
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
      <div className="border-b border-[#E6E4EE] pb-8 mb-8">
        <p className="text-xs font-mono text-violet-700 mb-2">Discovery Feed</p>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
          ZanFest Radar
        </h1>
        <p className="text-base text-[#4B485E] max-w-2xl leading-relaxed">
          Interesting websites, applied AI discoveries, new software releases, and open digital
          resources vetted by the ZanFest editorial desk.
        </p>
      </div>

      {/* Filter Toolbar */}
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
            All Radar
          </button>
          {radarCategories.map((cat) => (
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
          <label htmlFor="radar-search" className="sr-only">
            Filter Radar discoveries
          </label>
          <input
            id="radar-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter Radar feed..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#D9D6E6] text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
      </div>

      {error && <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 bg-[#EFEFF5] animate-pulse" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="bg-white border border-[#E6E4EE] p-12 text-center">
          <p className="text-base font-medium text-[#111019] mb-1">No Radar entries match your filter</p>
          <p className="text-sm text-[#6B6780]">Try clearing the search query or switching to All Radar.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => (
            <article
              key={article.id}
              className="bg-white border border-[#E6E4EE] flex flex-col justify-between hover:border-[#C5BFD8] transition-colors"
            >
              <div>
                <div className="aspect-[4/3] overflow-hidden bg-[#F3F2F7]">
                  <SafeImage
                    src={article.coverImage}
                    alt={article.title}
                    label={catMap.get(article.categoryId || '') || 'Radar'}
                  />
                </div>
                <div className="p-6">
                  <div className="text-xs text-[#6B6780] mb-2">
                    <span>{catMap.get(article.categoryId || '') || 'Discovery'}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{article.readTimeMinutes} min read</span>
                    {article.featured && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-violet-700 font-medium">Featured</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-lg font-display font-semibold text-[#111019] leading-snug mb-2">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article)}
                      className="text-left hover:text-violet-700 transition-colors"
                    >
                      {article.title}
                    </button>
                  </h2>
                  <p className="text-sm text-[#4B485E] leading-relaxed line-clamp-3">
                    {article.excerpt}
                  </p>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-[#EFEFF5] flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => onOpenArticle(article)}
                  className="font-semibold text-violet-700 hover:text-violet-900"
                >
                  Read Brief
                </button>
                <div className="flex items-center gap-3">
                  {article.externalUrl && (
                    <a
                      href={article.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`External source for ${article.title}`}
                      className="text-[#6B6780] hover:text-[#111019] inline-flex items-center gap-1"
                    >
                      <span>Source</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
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
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
