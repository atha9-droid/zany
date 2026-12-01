import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Check } from 'lucide-react';
import { Article, BootstrapData, RouteId } from '../types/zanfest';
import { SafeImage } from '../components/SafeImage';
import { apiFetch } from '../lib/api';

interface HomePageProps {
  data: BootstrapData | null;
  loading: boolean;
  isBookmarked: (type: string, id: string) => boolean;
  onToggleBookmark: (type: 'article' | 'ai_tool' | 'game' | 'challenge' | 'project', id: string) => void;
  onNavigate: (route: RouteId) => void;
  onOpenArticle: (article: Article) => void;
  onOpenSearch: () => void;
}

const SLOT_LABELS: Record<string, string> = {
  ai: '01. AI Discovery',
  gaming: '02. Gaming Discovery',
  technology: '03. Technology Discovery',
  website: '04. Useful Website',
  learning: '05. Learning Resource',
};

export const HomePage: React.FC<HomePageProps> = ({
  data,
  loading,
  isBookmarked,
  onToggleBookmark,
  onNavigate,
  onOpenArticle,
  onOpenSearch,
}) => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [newsletterMsg, setNewsletterMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMsg(null);
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setNewsletterMsg({ type: 'err', text: 'Enter a valid email address.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: trimmed }),
      });
      setNewsletterMsg({ type: 'ok', text: res.message });
      setEmail('');
    } catch (err: any) {
      setNewsletterMsg({ type: 'err', text: err?.message || 'Unable to subscribe right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  const categoryNameById = new Map<string, string>(
    (data?.categories || []).map((c) => [c.id, c.name])
  );

  const leadArticle = data?.trendingArticles?.[0] || null;
  const secondaryArticles = data?.trendingArticles?.slice(1, 5) || [];

  const orderedDrop = ['ai', 'gaming', 'technology', 'website', 'learning']
    .map((slot) => data?.latestWeeklyDrop.find((d) => d.slotType === slot))
    .filter(Boolean);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#E6E4EE] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-violet-700 mb-4">
                  Explore. Create. Elevate.
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-display font-bold tracking-tight text-[#111019] leading-[1.06] mb-6">
                  Discover What&apos;s Next.
                </h1>
                <p className="text-base sm:text-lg text-[#4B485E] leading-relaxed max-w-xl mb-8">
                  ZanFest is a curated digital discovery platform bringing together verified AI
                  tools, practical technology guides, PC gaming insights, creator workflows, and
                  hands-on skill quests in one cohesive destination.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('radar')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-violet-700 text-white text-sm font-medium hover:bg-violet-800 transition-colors"
                  >
                    <span>Explore ZanFest</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSearch}
                    className="inline-flex items-center gap-2 px-5 py-3 border border-[#D9D6E6] text-[#111019] text-sm font-medium hover:border-[#111019] transition-colors"
                  >
                    <span>Search Directory</span>
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#E6E4EE] grid grid-cols-3 gap-6 text-left">
                <div>
                  <div className="font-mono text-xl font-semibold text-[#111019] tabular-nums">
                    12
                  </div>
                  <div className="text-xs text-[#6B6780] mt-0.5">Curated Destinations</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-semibold text-[#111019] tabular-nums">
                    {data?.totalAiTools ?? data?.featuredTools?.length ?? 12}
                  </div>
                  <div className="text-xs text-[#6B6780] mt-0.5">Reviewed AI Tools</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-semibold text-[#111019] tabular-nums">
                    5
                  </div>
                  <div className="text-xs text-[#6B6780] mt-0.5">Picks Every Weekly Drop</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="w-full h-full min-h-[280px] lg:min-h-[420px] bg-[#F3F2F7] overflow-hidden border border-[#E6E4EE]">
                <SafeImage
                  src="/src/assets/images/hero_editorial_discovery_1796066570555.jpg"
                  alt="ZanFest minimalist editorial studio table with laptop and deep-violet prism"
                  label="ZanFest Editorial"
                  priority
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Discoveries (ZanFest Radar) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E6E4EE]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono text-violet-700 mb-1">ZanFest Radar</p>
            <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#111019]">
              Trending Discoveries
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('radar')}
            className="text-sm font-medium text-[#111019] hover:text-violet-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>Open Radar Feed</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 h-80 bg-[#EFEFF5] animate-pulse" />
            <div className="lg:col-span-5 space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 bg-[#EFEFF5] animate-pulse" />
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {leadArticle && (
              <article className="lg:col-span-7 bg-white border border-[#E6E4EE] flex flex-col">
                <div className="aspect-[16/9] overflow-hidden bg-[#F3F2F7]">
                  <SafeImage
                    src={leadArticle.coverImage}
                    alt={leadArticle.title}
                    label={categoryNameById.get(leadArticle.categoryId || '') || 'Radar'}
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#6B6780] mb-2">
                      <span>{categoryNameById.get(leadArticle.categoryId || '') || 'Discovery'}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{leadArticle.authorName}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{leadArticle.readTimeMinutes} min read</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-display font-semibold text-[#111019] mb-3">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(leadArticle)}
                        className="text-left hover:text-violet-700 transition-colors"
                      >
                        {leadArticle.title}
                      </button>
                    </h3>
                    <p className="text-sm text-[#4B485E] leading-relaxed">{leadArticle.excerpt}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#EFEFF5] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(leadArticle)}
                      className="text-xs font-semibold text-violet-700 hover:text-violet-900"
                    >
                      Read Full Brief
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark('article', leadArticle.id)}
                      aria-label={`Bookmark ${leadArticle.title}`}
                      className={`inline-flex items-center gap-1 text-xs ${
                        isBookmarked('article', leadArticle.id)
                          ? 'text-violet-700 font-medium'
                          : 'text-[#6B6780] hover:text-[#111019]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{isBookmarked('article', leadArticle.id) ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                </div>
              </article>
            )}

            <div className="lg:col-span-5 divide-y divide-[#E6E4EE] border-y border-[#E6E4EE] bg-white px-6">
              {secondaryArticles.map((item) => (
                <article key={item.id} className="py-5">
                  <div className="text-xs text-[#6B6780] mb-1.5">
                    <span>{categoryNameById.get(item.categoryId || '') || 'Radar'}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{item.readTimeMinutes} min read</span>
                  </div>
                  <h3 className="text-base font-display font-semibold text-[#111019] mb-1.5 leading-snug">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(item)}
                      className="text-left hover:text-violet-700 transition-colors"
                    >
                      {item.title}
                    </button>
                  </h3>
                  <p className="text-xs text-[#4B485E] line-clamp-2 leading-relaxed">
                    {item.excerpt}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Featured AI Tools */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E6E4EE]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono text-violet-700 mb-1">AI Discovery Hub</p>
            <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#111019]">
              Featured AI Tools
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ai-hub')}
            className="text-sm font-medium text-[#111019] hover:text-violet-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>Browse Full Directory</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data?.featuredTools || []).map((tool) => (
            <div
              key={tool.id}
              className="bg-white border border-[#E6E4EE] p-6 flex flex-col justify-between hover:border-[#C5BFD8] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-lg font-display font-semibold text-[#111019]">
                      {tool.name}
                    </h3>
                    <div className="text-xs text-[#6B6780] mt-0.5">
                      <span>{categoryNameById.get(tool.categoryId || '') || 'AI Tool'}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{tool.pricingType}</span>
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
              </div>

              <div className="pt-4 border-t border-[#EFEFF5] flex items-center justify-between text-xs">
                <span className="text-[#6B6780] tabular-nums">
                  Reviewed{' '}
                  {new Date(tool.verifiedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
                <a
                  href={tool.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-violet-700 hover:text-violet-900"
                >
                  <span>Official Site</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Gaming Discoveries & Technology Highlights Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E6E4EE]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Gaming Universe Column */}
          <div className="lg:col-span-6">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-mono text-violet-700 mb-1">Gaming Universe</p>
                <h2 className="text-2xl font-display font-semibold text-[#111019]">
                  Gaming Discoveries
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('gaming')}
                className="text-xs font-medium text-[#111019] hover:text-violet-700 inline-flex items-center gap-1"
              >
                <span>All Games</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-4">
              {(data?.featuredGames || []).slice(0, 3).map((game) => (
                <div
                  key={game.id}
                  className="bg-white border border-[#E6E4EE] p-5 flex flex-col sm:flex-row gap-4 justify-between"
                >
                  <div>
                    <div className="text-xs text-[#6B6780] mb-1">
                      {game.genre} · {game.platform}
                    </div>
                    <h3 className="text-base font-display font-semibold text-[#111019] mb-1">
                      {game.name}
                    </h3>
                    <p className="text-xs text-[#4B485E] leading-relaxed line-clamp-2">
                      {game.reviewSummary || game.description}
                    </p>
                  </div>
                  <div className="shrink-0 flex sm:flex-col items-start sm:items-end justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('gaming')}
                      className="text-xs font-medium text-violet-700 hover:underline whitespace-nowrap"
                    >
                      PC Specs &amp; Guide
                    </button>
                    <a
                      href={game.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#6B6780] hover:text-[#111019] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>Official</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tech Arena Column */}
          <div className="lg:col-span-6">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-mono text-violet-700 mb-1">Tech Arena</p>
                <h2 className="text-2xl font-display font-semibold text-[#111019]">
                  Technology Highlights
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tech')}
                className="text-xs font-medium text-[#111019] hover:text-violet-700 inline-flex items-center gap-1"
              >
                <span>Open Tech Arena</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
              {(data?.techArticles || []).map((article) => (
                <article key={article.id} className="p-5">
                  <div className="text-xs text-[#6B6780] mb-1">
                    {categoryNameById.get(article.categoryId || '') || 'Technology'} ·{' '}
                    {article.readTimeMinutes} min read
                  </div>
                  <h3 className="text-base font-display font-semibold text-[#111019] mb-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article)}
                      className="text-left hover:text-violet-700 transition-colors"
                    >
                      {article.title}
                    </button>
                  </h3>
                  <p className="text-xs text-[#4B485E] leading-relaxed">{article.excerpt}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Creator Resources & Skill Quest Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E6E4EE]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-mono text-violet-700 mb-1">Creator Toolkit</p>
                <h2 className="text-2xl font-display font-semibold text-[#111019]">
                  Creator Resources
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('creator-toolkit')}
                className="text-xs font-medium text-[#111019] hover:text-violet-700 inline-flex items-center gap-1"
              >
                <span>Open Toolkit</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-[#E6E4EE] p-6 mb-4">
              <h3 className="text-lg font-display font-semibold text-[#111019] mb-2">
                Content Idea &amp; Caption Generators
              </h3>
              <p className="text-sm text-[#4B485E] leading-relaxed mb-4">
                Generate structured editorial concepts, video hooks, and platform-tailored captions
                powered by our secure server-side AI integration—plus curated guides for editing,
                thumbnails, and audio.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('creator-toolkit')}
                className="px-4 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700 transition-colors"
              >
                Launch Creator Toolkit
              </button>
            </div>

            <div className="space-y-3">
              {(data?.creatorArticles || []).slice(0, 2).map((article) => (
                <div key={article.id} className="bg-white border border-[#E6E4EE] p-4">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(article)}
                    className="text-sm font-semibold text-[#111019] hover:text-violet-700 text-left block mb-1"
                  >
                    {article.title}
                  </button>
                  <p className="text-xs text-[#4B485E] line-clamp-2">{article.excerpt}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-mono text-violet-700 mb-1">Interactive Learning</p>
                <h2 className="text-2xl font-display font-semibold text-[#111019]">
                  Skill Quest Preview
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('skill-quest')}
                className="text-xs font-medium text-[#111019] hover:text-violet-700 inline-flex items-center gap-1"
              >
                <span>Start a Quest</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
              {(data?.challengesPreview || []).map((q) => (
                <div key={q.id} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#6B6780] mb-1 tabular-nums">
                      {categoryNameById.get(q.categoryId || '') || 'Skill Quest'} · {q.difficulty} ·{' '}
                      {q.estimatedMinutes} min
                    </div>
                    <h3 className="text-base font-display font-semibold text-[#111019] mb-1">
                      {q.title}
                    </h3>
                    <p className="text-xs text-[#4B485E] line-clamp-2">{q.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('skill-quest')}
                    className="shrink-0 px-3 py-1.5 border border-[#D9D6E6] text-xs font-medium text-[#111019] hover:border-violet-600 hover:text-violet-700"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* The Weekly Drop — Editorial Contrast Section */}
      <section className="bg-[#111019] text-[#F5F4FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-6 border-b border-[#252236]">
            <div>
              <p className="text-xs font-mono text-violet-300 mb-2">
                {data?.latestWeeklyDrop?.[0]?.weekLabel || 'The Weekly Drop'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-display font-semibold text-white">
                Five Handpicked Discoveries. Zero Filler.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('weekly-drop')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-300 hover:text-white whitespace-nowrap shrink-0"
            >
              <span>View Full Archive</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {orderedDrop.map((drop) =>
              drop ? (
                <div
                  key={drop.id}
                  className="bg-[#181624] border border-[#2A263D] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs font-mono text-violet-300 mb-3">
                      {SLOT_LABELS[drop.slotType] || drop.slotType}
                    </div>
                    <h3 className="text-base font-display font-semibold text-white mb-2 leading-snug">
                      {drop.title}
                    </h3>
                    <p className="text-xs text-[#B6B2C9] leading-relaxed mb-4">{drop.summary}</p>
                  </div>
                  <a
                    href={drop.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-white pt-3 border-t border-[#2A263D]"
                  >
                    <span>Explore Pick</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : null
            )}
          </div>
        </div>
      </section>

      {/* Newsletter Subscription */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="bg-white border border-[#E6E4EE] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-mono text-violet-700 mb-2">Newsletter</p>
            <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#111019] mb-3">
              Receive The Weekly Drop every Friday.
            </h2>
            <p className="text-sm text-[#4B485E] leading-relaxed max-w-xl">
              One AI discovery, one gaming pick, one technology explainer, one remarkable website,
              and one practical learning resource—curated by the ZanFest editorial desk.
            </p>
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address for Weekly Drop newsletter
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@domain.com"
                className="flex-1 px-4 py-3 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-[#111019] text-white text-sm font-medium hover:bg-violet-700 transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {submitting ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
            {newsletterMsg && (
              <p
                role="status"
                className={`mt-3 text-xs flex items-center gap-1.5 ${
                  newsletterMsg.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {newsletterMsg.type === 'ok' && <Check className="w-3.5 h-3.5" />}
                <span>{newsletterMsg.text}</span>
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
