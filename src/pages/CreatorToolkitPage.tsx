import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Article } from '../types/zanfest';
import { SafeImage } from '../components/SafeImage';

interface CreatorToolkitPageProps {
  onOpenArticle: (article: Article) => void;
}

interface GeneratedIdea {
  title: string;
  angle: string;
  hook: string;
  format: string;
}

interface GeneratedCaption {
  style: string;
  caption: string;
  hashtags: string[];
}

const CURATED_CREATOR_RESOURCES = [
  {
    group: 'Video Editing',
    name: 'DaVinci Resolve',
    summary: 'Professional non-linear editing, Fairlight audio mixing, and color grading with a generous free tier.',
    url: 'https://www.blackmagicdesign.com/products/davinciresolve',
  },
  {
    group: 'Video Editing',
    name: 'CapCut Web & Desktop',
    summary: 'Fast timeline editing, auto-caption timing, and vertical format templates for short-form creators.',
    url: 'https://www.capcut.com/',
  },
  {
    group: 'Thumbnails & Design',
    name: 'Figma',
    summary: 'Precision layout frames, reusable thumbnail templates, and typography systems in the browser.',
    url: 'https://www.figma.com/',
  },
  {
    group: 'Thumbnails & Design',
    name: 'Photopea',
    summary: 'Browser-native raster and PSD editor for quick cutouts, masking, and color curves without installing software.',
    url: 'https://www.photopea.com/',
  },
  {
    group: 'Audio & Music',
    name: 'Audacity',
    summary: 'Open-source multitrack audio recorder and editor for voice cleanup, EQ, and loudness normalization.',
    url: 'https://www.audacityteam.org/',
  },
  {
    group: 'Creator Productivity',
    name: 'Obsidian',
    summary: 'Local-first Markdown script vault for organizing research notes, video outlines, and publishing calendars.',
    url: 'https://obsidian.md/',
  },
];

export const CreatorToolkitPage: React.FC<CreatorToolkitPageProps> = ({ onOpenArticle }) => {
  const [activeTool, setActiveTool] = useState<'ideas' | 'captions'>('ideas');
  const [guides, setGuides] = useState<Article[]>([]);

  // Idea generator state
  const [niche, setNiche] = useState('Tech & Developer Workflows');
  const [audience, setAudience] = useState('Students and early-career builders');
  const [ideaPlatform, setIdeaPlatform] = useState('YouTube');
  const [goal, setGoal] = useState('Build authority with practical tutorials');
  const [ideas, setIdeas] = useState<GeneratedIdea[]>([]);
  const [ideaLoading, setIdeaLoading] = useState(false);
  const [ideaError, setIdeaError] = useState<string | null>(null);

  // Caption generator state
  const [topic, setTopic] = useState('');
  const [captionPlatform, setCaptionPlatform] = useState('Instagram');
  const [tone, setTone] = useState('Editorial & Concise');
  const [callToAction, setCallToAction] = useState('Bookmark this checklist for your next edit');
  const [captions, setCaptions] = useState<GeneratedCaption[]>([]);
  const [captionLoading, setCaptionLoading] = useState(false);
  const [captionError, setCaptionError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Article[]>('/api/articles?section=creator')
      .then(setGuides)
      .catch((err) => console.error('Creator guides error:', err));
  }, []);

  const handleGenerateIdeas = async (e: React.FormEvent) => {
    e.preventDefault();
    setIdeaError(null);
    if (niche.trim().length < 2 || audience.trim().length < 2) {
      setIdeaError('Provide both your niche and target audience.');
      return;
    }
    setIdeaLoading(true);
    try {
      const res = await apiFetch<{ ideas: GeneratedIdea[] }>('/api/creator-toolkit/ideas', {
        method: 'POST',
        body: JSON.stringify({
          niche: niche.trim(),
          audience: audience.trim(),
          platform: ideaPlatform,
          goal: goal.trim(),
        }),
      });
      setIdeas(res.ideas || []);
    } catch (err: any) {
      setIdeaError(err?.message || 'Unable to generate ideas right now.');
    } finally {
      setIdeaLoading(false);
    }
  };

  const handleGenerateCaptions = async (e: React.FormEvent) => {
    e.preventDefault();
    setCaptionError(null);
    if (topic.trim().length < 3) {
      setCaptionError('Describe your post topic (at least 3 characters).');
      return;
    }
    setCaptionLoading(true);
    try {
      const res = await apiFetch<{ captions: GeneratedCaption[] }>(
        '/api/creator-toolkit/captions',
        {
          method: 'POST',
          body: JSON.stringify({
            topic: topic.trim(),
            platform: captionPlatform,
            tone,
            callToAction: callToAction.trim(),
          }),
        }
      );
      setCaptions(res.captions || []);
    } catch (err: any) {
      setCaptionError(err?.message || 'Unable to generate captions right now.');
    } finally {
      setCaptionLoading(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(key);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      // Clipboard blocked in sandbox
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <p className="text-xs font-mono text-violet-700 mb-2">Studio Utilities &amp; Guides</p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
            Creator Toolkit
          </h1>
          <p className="text-base text-[#4B485E] leading-relaxed max-w-2xl">
            Practical workflows for video editors, writers, and independent creators—combining
            live server-side AI ideation and caption drafting with vetted editing, thumbnail, and
            production guides.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="aspect-[16/9] overflow-hidden border border-[#E6E4EE] bg-[#111019]">
            <SafeImage
              src="/src/assets/images/creator_showcase_studio_1796066575500.jpg"
              alt="Digital creator desk with camera, microphone, and color-grading monitor"
              label="Creator Studio"
            />
          </div>
        </div>
      </div>

      {/* Live AI Generators */}
      <section className="bg-white border border-[#E6E4EE] mb-12">
        <div className="px-6 py-4 border-b border-[#E6E4EE] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTool('ideas')}
              className={`px-4 py-2 text-xs font-medium transition-colors ${
                activeTool === 'ideas'
                  ? 'bg-[#111019] text-white'
                  : 'text-[#4B485E] hover:bg-[#F3F2F7]'
              }`}
            >
              Content Idea Generator
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('captions')}
              className={`px-4 py-2 text-xs font-medium transition-colors ${
                activeTool === 'captions'
                  ? 'bg-[#111019] text-white'
                  : 'text-[#4B485E] hover:bg-[#F3F2F7]'
              }`}
            >
              Caption Generator
            </button>
          </div>
          <span className="text-xs text-[#6B6780]">
            Powered by server-side AI integration
          </span>
        </div>

        <div className="p-6 sm:p-8">
          {activeTool === 'ideas' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={handleGenerateIdeas} className="lg:col-span-5 space-y-4">
                <div>
                  <label htmlFor="idea-niche" className="block text-xs font-medium text-[#111019] mb-1.5">
                    Niche or Subject Area
                  </label>
                  <input
                    id="idea-niche"
                    type="text"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="idea-audience" className="block text-xs font-medium text-[#111019] mb-1.5">
                    Target Audience
                  </label>
                  <input
                    id="idea-audience"
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="idea-platform" className="block text-xs font-medium text-[#111019] mb-1.5">
                      Platform
                    </label>
                    <select
                      id="idea-platform"
                      value={ideaPlatform}
                      onChange={(e) => setIdeaPlatform(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                    >
                      <option>YouTube</option>
                      <option>Short-Form Video (Reels/Shorts)</option>
                      <option>Newsletter / Blog</option>
                      <option>LinkedIn / X Thread</option>
                      <option>Podcast</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="idea-goal" className="block text-xs font-medium text-[#111019] mb-1.5">
                      Primary Goal
                    </label>
                    <input
                      id="idea-goal"
                      type="text"
                      value={goal}
                      onChange={(e) => setGoal(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={ideaLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-700 text-white text-sm font-medium hover:bg-violet-800 transition-colors disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>{ideaLoading ? 'Generating Ideas...' : 'Generate 5 Content Ideas'}</span>
                </button>
                {ideaError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">
                    {ideaError}
                  </p>
                )}
              </form>

              <div className="lg:col-span-7">
                {ideas.length === 0 ? (
                  <div className="h-full min-h-[240px] border border-dashed border-[#D9D6E6] bg-[#FAFAFC] p-6 flex flex-col justify-center">
                    <h2 className="text-base font-display font-semibold text-[#111019] mb-1">
                      Structured Content Concepts
                    </h2>
                    <p className="text-sm text-[#6B6780] max-w-md">
                      Submit your niche, audience, and format to generate five original concepts
                      complete with editorial angles and opening hooks.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {ideas.map((idea, idx) => (
                      <div key={idx} className="border border-[#E6E4EE] p-4 bg-[#FAFAFC]">
                        <div className="flex items-start justify-between gap-3 mb-1.5">
                          <h3 className="text-base font-display font-semibold text-[#111019]">
                            {idx + 1}. {idea.title}
                          </h3>
                          <span className="text-xs font-mono text-violet-700 shrink-0">
                            {idea.format}
                          </span>
                        </div>
                        <p className="text-xs text-[#4B485E] mb-2">{idea.angle}</p>
                        <p className="text-xs text-[#111019]">
                          <span className="font-semibold">Opening hook: </span>
                          &ldquo;{idea.hook}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={handleGenerateCaptions} className="lg:col-span-5 space-y-4">
                <div>
                  <label htmlFor="caption-topic" className="block text-xs font-medium text-[#111019] mb-1.5">
                    What is your post about?
                  </label>
                  <textarea
                    id="caption-topic"
                    rows={3}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    required
                    placeholder="e.g., How I cut my DaVinci Resolve audio mixing workflow down to 5 minutes..."
                    className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="caption-platform" className="block text-xs font-medium text-[#111019] mb-1.5">
                      Platform
                    </label>
                    <select
                      id="caption-platform"
                      value={captionPlatform}
                      onChange={(e) => setCaptionPlatform(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                    >
                      <option>Instagram</option>
                      <option>YouTube Description</option>
                      <option>LinkedIn</option>
                      <option>X / Threads</option>
                      <option>TikTok</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="caption-tone" className="block text-xs font-medium text-[#111019] mb-1.5">
                      Tone
                    </label>
                    <select
                      id="caption-tone"
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                    >
                      <option>Editorial &amp; Concise</option>
                      <option>Conversational &amp; Warm</option>
                      <option>Analytical &amp; Direct</option>
                      <option>Story-Driven</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="caption-cta" className="block text-xs font-medium text-[#111019] mb-1.5">
                    Call to Action
                  </label>
                  <input
                    id="caption-cta"
                    type="text"
                    value={callToAction}
                    onChange={(e) => setCallToAction(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={captionLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-700 text-white text-sm font-medium hover:bg-violet-800 transition-colors disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>{captionLoading ? 'Drafting Captions...' : 'Generate Captions'}</span>
                </button>
                {captionError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">
                    {captionError}
                  </p>
                )}
              </form>

              <div className="lg:col-span-7">
                {captions.length === 0 ? (
                  <div className="h-full min-h-[240px] border border-dashed border-[#D9D6E6] bg-[#FAFAFC] p-6 flex flex-col justify-center">
                    <h2 className="text-base font-display font-semibold text-[#111019] mb-1">
                      Platform-Ready Captions
                    </h2>
                    <p className="text-sm text-[#6B6780] max-w-md">
                      Enter your post topic and desired tone to draft four distinct caption angles
                      with focused, non-spam hashtags.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {captions.map((item, idx) => {
                      const fullText = `${item.caption}\n\n${item.hashtags.join(' ')}`;
                      const key = `cap-${idx}`;
                      return (
                        <div key={key} className="border border-[#E6E4EE] p-4 bg-[#FAFAFC]">
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <span className="text-xs font-mono text-violet-700">{item.style}</span>
                            <button
                              type="button"
                              onClick={() => copyText(key, fullText)}
                              className="inline-flex items-center gap-1 text-xs text-[#4B485E] hover:text-[#111019]"
                            >
                              {copiedIndex === key ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="text-sm text-[#111019] whitespace-pre-line leading-relaxed mb-2">
                            {item.caption}
                          </p>
                          <p className="text-xs text-[#6B6780] font-mono">
                            {item.hashtags.join(' ')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Curated Creator Software & Guides */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <section className="lg:col-span-7">
          <p className="text-xs font-mono text-violet-700 mb-1">Verified Stack</p>
          <h2 className="text-2xl font-display font-semibold text-[#111019] mb-5">
            Video Editing, Thumbnail &amp; Audio Resources
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CURATED_CREATOR_RESOURCES.map((res) => (
              <div
                key={res.name}
                className="bg-white border border-[#E6E4EE] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-[#6B6780] mb-1">{res.group}</div>
                  <h3 className="text-base font-display font-semibold text-[#111019] mb-1.5">
                    {res.name}
                  </h3>
                  <p className="text-xs text-[#4B485E] leading-relaxed mb-4">{res.summary}</p>
                </div>
                <a
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900"
                >
                  <span>Visit Official Site</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5">
          <p className="text-xs font-mono text-violet-700 mb-1">Editorial Playbooks</p>
          <h2 className="text-2xl font-display font-semibold text-[#111019] mb-5">
            Social Media &amp; Production Guides
          </h2>
          <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
            {guides.map((guide) => (
              <article key={guide.id} className="p-5">
                <div className="text-xs text-[#6B6780] mb-1">
                  By {guide.authorName} · {guide.readTimeMinutes} min read
                </div>
                <h3 className="text-base font-display font-semibold text-[#111019] mb-2">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(guide)}
                    className="text-left hover:text-violet-700"
                  >
                    {guide.title}
                  </button>
                </h3>
                <p className="text-xs text-[#4B485E] leading-relaxed mb-3">{guide.excerpt}</p>
                <button
                  type="button"
                  onClick={() => onOpenArticle(guide)}
                  className="text-xs font-semibold text-violet-700 hover:text-violet-900"
                >
                  Read Guide
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
