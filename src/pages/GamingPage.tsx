import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Article, Game } from '../types/zanfest';
import { SafeImage } from '../components/SafeImage';

interface GamingPageProps {
  isBookmarked: (type: string, id: string) => boolean;
  onToggleBookmark: (type: 'game' | 'article', id: string) => void;
  onOpenArticle: (article: Article) => void;
}

export const GamingPage: React.FC<GamingPageProps> = ({
  isBookmarked,
  onToggleBookmark,
  onOpenArticle,
}) => {
  const [games, setGames] = useState<Game[]>([]);
  const [guides, setGuides] = useState<Article[]>([]);
  const [genre, setGenre] = useState('all');
  const [query, setQuery] = useState('');
  const [expandedGameId, setExpandedGameId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (genre !== 'all') params.set('genre', genre);
        if (query.trim()) params.set('q', query.trim());
        const [gameRows, articleRows] = await Promise.all([
          apiFetch<Game[]>(`/api/games?${params}`),
          apiFetch<Article[]>('/api/articles?section=gaming'),
        ]);
        if (!cancelled) {
          setGames(gameRows);
          setGuides(articleRows);
          if (gameRows.length > 0 && !expandedGameId) {
            setExpandedGameId(gameRows[0].id);
          }
        }
      } catch (err) {
        console.error('Gaming load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const timer = setTimeout(load, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [genre, query]);

  const genres = ['all', 'RPG', 'Action Roguelike', 'Action RPG', 'Strategy & Simulation'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <p className="text-xs font-mono text-violet-700 mb-2">Reviews · PC Specs · Guides</p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
            Gaming Universe
          </h1>
          <p className="text-base text-[#4B485E] leading-relaxed max-w-2xl">
            Curated game discoveries, candid review summaries, official PC system requirements, and
            quiet performance optimization guides. All hardware expectations are clearly labeled as
            estimates—never fabricated lab benchmarks.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="aspect-[16/9] overflow-hidden border border-[#E6E4EE] bg-[#111019]">
            <SafeImage
              src="/src/assets/images/gaming_universe_rig_1796066571679.jpg"
              alt="Minimalist custom desktop gaming workstation"
              label="Gaming Universe"
            />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-1.5 flex-wrap">
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenre(g)}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                genre === g
                  ? 'bg-[#111019] text-white'
                  : 'bg-white border border-[#E6E4EE] text-[#4B485E] hover:text-[#111019]'
              }`}
            >
              {g === 'all' ? 'All Genres' : g}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[#8A869E] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="gaming-search" className="sr-only">
            Search games
          </label>
          <input
            id="gaming-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games or genres..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#D9D6E6] text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Featured Games & PC Requirements */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 bg-[#EFEFF5] animate-pulse" />
          ))}
        </div>
      ) : games.length === 0 ? (
        <div className="bg-white border border-[#E6E4EE] p-12 text-center mb-12">
          <p className="text-base font-medium text-[#111019]">No games found for this filter.</p>
        </div>
      ) : (
        <div className="space-y-6 mb-14">
          {games.map((game) => {
            const expanded = expandedGameId === game.id;
            return (
              <article key={game.id} className="bg-white border border-[#E6E4EE]">
                <div className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="text-xs text-[#6B6780] mb-1.5">
                      <span>{game.genre}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{game.platform}</span>
                      {game.featured && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-violet-700 font-medium">Featured Pick</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-2xl font-display font-semibold text-[#111019] mb-2">
                      {game.name}
                    </h2>
                    <p className="text-sm text-[#4B485E] leading-relaxed mb-3 max-w-3xl">
                      {game.description}
                    </p>
                    {game.reviewSummary && (
                      <p className="text-sm text-[#111019] bg-[#FAFAFC] border border-[#EFEFF5] p-3.5 max-w-3xl">
                        <span className="font-semibold">Editorial Note: </span>
                        {game.reviewSummary}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-3 shrink-0">
                    <a
                      href={game.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700 transition-colors"
                    >
                      <span>Official Page</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark('game', game.id)}
                        aria-label={`Bookmark ${game.name}`}
                        className={`inline-flex items-center gap-1 text-xs ${
                          isBookmarked('game', game.id)
                            ? 'text-violet-700 font-medium'
                            : 'text-[#6B6780] hover:text-[#111019]'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{isBookmarked('game', game.id) ? 'Saved' : 'Save'}</span>
                      </button>

                      {game.pcRequirements && (
                        <button
                          type="button"
                          onClick={() => setExpandedGameId(expanded ? null : game.id)}
                          aria-expanded={expanded}
                          className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:text-violet-900"
                        >
                          <span>PC Requirements</span>
                          {expanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {expanded && game.pcRequirements && (
                  <div className="px-6 pb-6 pt-5 border-t border-[#E6E4EE] bg-[#FAFAFC]">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                      <div>
                        <h3 className="text-xs font-mono uppercase tracking-wider text-[#6B6780] mb-3">
                          Minimum Specification
                        </h3>
                        <dl className="space-y-2 text-xs">
                          <div className="flex justify-between gap-4 py-1 border-b border-[#EFEFF5]">
                            <dt className="text-[#6B6780]">CPU</dt>
                            <dd className="text-[#111019] font-medium text-right">
                              {game.pcRequirements.minimumCpu}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-1 border-b border-[#EFEFF5]">
                            <dt className="text-[#6B6780]">GPU</dt>
                            <dd className="text-[#111019] font-medium text-right">
                              {game.pcRequirements.minimumGpu}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-1 border-b border-[#EFEFF5]">
                            <dt className="text-[#6B6780]">Memory</dt>
                            <dd className="text-[#111019] font-medium text-right">
                              {game.pcRequirements.minimumRam}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div>
                        <h3 className="text-xs font-mono uppercase tracking-wider text-violet-700 mb-3">
                          Recommended Specification
                        </h3>
                        <dl className="space-y-2 text-xs">
                          <div className="flex justify-between gap-4 py-1 border-b border-[#EFEFF5]">
                            <dt className="text-[#6B6780]">CPU</dt>
                            <dd className="text-[#111019] font-medium text-right">
                              {game.pcRequirements.recommendedCpu}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-1 border-b border-[#EFEFF5]">
                            <dt className="text-[#6B6780]">GPU</dt>
                            <dd className="text-[#111019] font-medium text-right">
                              {game.pcRequirements.recommendedGpu}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 py-1 border-b border-[#EFEFF5]">
                            <dt className="text-[#6B6780]">Memory &amp; Storage</dt>
                            <dd className="text-[#111019] font-medium text-right">
                              {game.pcRequirements.recommendedRam} · {game.pcRequirements.storage}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                    <p className="text-xs text-[#4B485E] leading-relaxed">
                      {game.pcRequirements.estimatedPerformanceNote}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Performance Guides & Gaming Articles */}
      {guides.length > 0 && (
        <section className="pt-10 border-t border-[#E6E4EE]">
          <p className="text-xs font-mono text-violet-700 mb-1">Performance Guides &amp; News</p>
          <h2 className="text-2xl font-display font-semibold text-[#111019] mb-6">
            Gaming Articles &amp; Optimization
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {guides.map((guide) => (
              <article key={guide.id} className="bg-white border border-[#E6E4EE] p-6">
                <div className="text-xs text-[#6B6780] mb-2">
                  By {guide.authorName} · {guide.readTimeMinutes} min read
                </div>
                <h3 className="text-xl font-display font-semibold text-[#111019] mb-2">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(guide)}
                    className="text-left hover:text-violet-700"
                  >
                    {guide.title}
                  </button>
                </h3>
                <p className="text-sm text-[#4B485E] leading-relaxed mb-4">{guide.excerpt}</p>
                <button
                  type="button"
                  onClick={() => onOpenArticle(guide)}
                  className="text-xs font-semibold text-violet-700 hover:text-violet-900"
                >
                  Read Performance Guide
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
