import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Category, CreatorProject } from '../types/zanfest';
import { SafeImage } from '../components/SafeImage';

interface CreatorShowcasePageProps {
  categories: Category[];
}

export const CreatorShowcasePage: React.FC<CreatorShowcasePageProps> = ({ categories }) => {
  const { profile, getToken } = useAuth();
  const showcaseCategories = categories.filter((c) => c.section === 'showcase');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState<CreatorProject[]>([]);
  const [loading, setLoading] = useState(true);

  const [submitOpen, setSubmitOpen] = useState(false);
  const [creatorName, setCreatorName] = useState(profile?.displayName || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [projectUrl, setProjectUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.displayName && !creatorName) {
      setCreatorName(profile.displayName);
    }
  }, [profile]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (selectedCategory !== 'all') params.set('categoryId', selectedCategory);
        if (query.trim()) params.set('q', query.trim());
        const rows = await apiFetch<CreatorProject[]>(`/api/projects?${params}`);
        if (!cancelled) setProjects(rows);
      } catch (err) {
        console.error('Showcase load error:', err);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (creatorName.trim().length < 2) {
      setSubmitError('Creator name must be at least 2 characters.');
      return;
    }
    if (title.trim().length < 3) {
      setSubmitError('Project title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 15) {
      setSubmitError('Describe your project in at least 15 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      const res = await apiFetch<{ message: string }>(
        '/api/projects',
        {
          method: 'POST',
          body: JSON.stringify({
            creatorName: creatorName.trim(),
            title: title.trim(),
            description: description.trim(),
            categoryId: categoryId || null,
            projectUrl: projectUrl.trim(),
          }),
        },
        token
      );
      setSubmitSuccess(res.message);
      setTitle('');
      setDescription('');
      setProjectUrl('');
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to submit project.');
    } finally {
      setSubmitting(false);
    }
  };

  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-mono text-violet-700 mb-2">Curated Community Portfolios</p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
            Creator Showcase
          </h1>
          <p className="text-base text-[#4B485E] max-w-2xl leading-relaxed">
            Independent web tools, visual design studies, motion craft, and indie game prototypes
            built by the ZanFest community. Every new submission undergoes editorial moderation
            before publication.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmitOpen((v) => !v);
            setSubmitError(null);
            setSubmitSuccess(null);
          }}
          className="inline-flex items-center gap-2 px-5 py-3 bg-violet-700 text-white text-sm font-medium hover:bg-violet-800 transition-colors self-start md:self-end whitespace-nowrap"
        >
          {submitOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{submitOpen ? 'Close Form' : 'Submit a Project'}</span>
        </button>
      </div>

      {/* Moderated Submission Form */}
      {submitOpen && (
        <section className="bg-white border border-[#E6E4EE] p-6 sm:p-8 mb-10">
          <h2 className="text-xl font-display font-semibold text-[#111019] mb-1">
            Submit Your Project for Review
          </h2>
          <p className="text-xs text-[#6B6780] mb-6">
            New submissions enter a pending moderation queue and appear publicly once approved by an
            administrator.
          </p>

          {submitError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {submitError}
            </div>
          )}
          {submitSuccess && (
            <div
              role="status"
              className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{submitSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-creator" className="block text-xs font-medium text-[#111019] mb-1">
                Creator Display Name
              </label>
              <input
                id="proj-creator"
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                required
                placeholder="Your name or studio"
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
              />
            </div>

            <div>
              <label htmlFor="proj-title" className="block text-xs font-medium text-[#111019] mb-1">
                Project Title
              </label>
              <input
                id="proj-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g., Kinetic Type Lab"
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
              />
            </div>

            <div>
              <label htmlFor="proj-category" className="block text-xs font-medium text-[#111019] mb-1">
                Category
              </label>
              <select
                id="proj-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
              >
                <option value="">Select category</option>
                {showcaseCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-url" className="block text-xs font-medium text-[#111019] mb-1">
                External Project URL (https://)
              </label>
              <input
                id="proj-url"
                type="url"
                value={projectUrl}
                onChange={(e) => setProjectUrl(e.target.value)}
                required
                placeholder="https://your-project.com"
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="proj-desc" className="block text-xs font-medium text-[#111019] mb-1">
                Project Description
              </label>
              <textarea
                id="proj-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                placeholder="Share what you built, tools used, and what makes it interesting..."
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-[#111019] text-white text-sm font-medium hover:bg-violet-700 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit for Moderation'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#111019] text-white'
                : 'bg-white border border-[#E6E4EE] text-[#4B485E] hover:text-[#111019]'
            }`}
          >
            All Projects
          </button>
          {showcaseCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-medium transition-colors ${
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
          <label htmlFor="showcase-search" className="sr-only">
            Search Creator Showcase
          </label>
          <input
            id="showcase-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects or creators..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#D9D6E6] text-sm focus:border-violet-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Approved Portfolio Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 bg-[#EFEFF5] animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white border border-[#E6E4EE] p-12 text-center">
          <p className="text-base font-medium text-[#111019]">
            No approved creator projects match this filter yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <article
              key={project.id}
              className="bg-white border border-[#E6E4EE] flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] overflow-hidden bg-[#111019]">
                  <SafeImage
                    src={project.previewImage}
                    alt={project.title}
                    label={catMap.get(project.categoryId || '') || 'Creator Showcase'}
                  />
                </div>
                <div className="p-6">
                  <div className="text-xs text-[#6B6780] mb-1.5">
                    <span>{catMap.get(project.categoryId || '') || 'Portfolio'}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>By {project.creatorName}</span>
                  </div>
                  <h2 className="text-lg font-display font-semibold text-[#111019] mb-2">
                    {project.title}
                  </h2>
                  <p className="text-sm text-[#4B485E] leading-relaxed">{project.description}</p>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-[#EFEFF5] flex items-center justify-between text-xs">
                <span className="text-[#6B6780]">Editorial Approved</span>
                <a
                  href={project.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-violet-700 hover:text-violet-900"
                >
                  <span>Visit Project</span>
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
