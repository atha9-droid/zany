import React, { useCallback, useEffect, useState } from 'react';
import { Check, Plus, Shield, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import {
  AiTool,
  Article,
  Category,
  CreatorProject,
  Game,
  Profile,
  SkillChallenge,
  WeeklyDropItem,
} from '../types/zanfest';

type AdminTab =
  | 'overview'
  | 'articles'
  | 'ai_tools'
  | 'gaming'
  | 'tech'
  | 'submissions'
  | 'quests'
  | 'weekly_drop'
  | 'newsletter'
  | 'users';

interface AdminOverviewData {
  counts: {
    articles: number;
    publishedArticles: number;
    aiTools: number;
    games: number;
    challenges: number;
    pendingProjects: number;
    approvedProjects: number;
    weeklyDrops: number;
    subscribers: number;
    users: number;
    unreadMessages: number;
  };
  articles: Article[];
  aiTools: AiTool[];
  games: Game[];
  challenges: SkillChallenge[];
  projects: CreatorProject[];
  weeklyDrops: WeeklyDropItem[];
  subscribers: Array<{ id: string; email: string; subscriptionStatus: string; createdAt: string }>;
  users: Profile[];
  messages: Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    actorEmail: string;
    action: string;
    entityType: string;
    summary: string;
    createdAt: string;
  }>;
}

interface AdminDashboardPageProps {
  categories: Category[];
  onDataChanged: () => void;
}

const ADMIN_NAV: Array<{ id: AdminTab; label: string }> = [
  { id: 'overview', label: '01. Overview' },
  { id: 'articles', label: '02. Articles' },
  { id: 'ai_tools', label: '03. AI Tools' },
  { id: 'gaming', label: '04. Gaming Content' },
  { id: 'tech', label: '05. Technology Content' },
  { id: 'submissions', label: '06. Creator Submissions' },
  { id: 'quests', label: '07. Skill Quest' },
  { id: 'weekly_drop', label: '08. Weekly Drop' },
  { id: 'newsletter', label: '09. Newsletter' },
  { id: 'users', label: '10. Users' },
];

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  categories,
  onDataChanged,
}) => {
  const { profile, loading: authLoading, openAuthModal, getToken } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Destructive confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Quick-create form state
  const [articleForm, setArticleForm] = useState({
    title: '',
    section: 'radar' as 'radar' | 'gaming' | 'tech' | 'creator',
    excerpt: '',
    content: '',
    categoryId: '',
    externalUrl: '',
    status: 'published' as 'published' | 'draft',
  });

  const [toolForm, setToolForm] = useState({
    name: '',
    description: '',
    categoryId: '',
    officialUrl: '',
    pricingType: 'Freemium' as 'Free' | 'Freemium' | 'Paid' | 'Open Source' | 'Pricing on site',
    featuresText: '',
  });

  const [gameForm, setGameForm] = useState({
    name: '',
    genre: 'RPG',
    platform: 'PC',
    officialUrl: '',
    description: '',
    reviewSummary: '',
  });

  const [questForm, setQuestForm] = useState({
    title: '',
    difficulty: 'Beginner' as 'Beginner' | 'Intermediate' | 'Advanced',
    categoryId: '',
    estimatedMinutes: 45,
    description: '',
    objectivesText: '',
    instructions: '',
  });

  const [dropForm, setDropForm] = useState({
    issueNumber: 13,
    weekLabel: 'Issue 13 · December 2026',
    slotType: 'ai' as 'ai' | 'gaming' | 'technology' | 'website' | 'learning',
    title: '',
    summary: '',
    url: '',
    highlightNote: '',
  });

  const loadOverview = useCallback(async () => {
    if (!profile || profile.role !== 'admin') return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await apiFetch<AdminOverviewData>('/api/admin/overview', {}, token);
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [profile, getToken]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const notify = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 3500);
  };

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="h-48 bg-[#EFEFF5] animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#E6E4EE] p-8 text-center">
          <Shield className="w-8 h-8 text-violet-700 mx-auto mb-3" />
          <h1 className="text-2xl font-display font-bold text-[#111019] mb-2">
            Administrator Authentication Required
          </h1>
          <p className="text-sm text-[#4B485E] mb-6">
            Sign in with an authorized ZanFest administrator account to access content management,
            moderation queues, and audit records.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-6 py-2.5 bg-[#111019] text-white text-sm font-medium hover:bg-violet-700"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (profile.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white border border-red-200 p-8 text-center">
          <Shield className="w-8 h-8 text-red-700 mx-auto mb-3" />
          <h1 className="text-2xl font-display font-bold text-[#111019] mb-2">
            Access Restricted
          </h1>
          <p className="text-sm text-[#4B485E]">
            Your account ({profile.email}) has standard member permissions. Administrative access is
            enforced strictly on the server.
          </p>
        </div>
      </div>
    );
  }

  const runAdminMutation = async (fn: (token: string | null) => Promise<void>, message: string) => {
    setError(null);
    try {
      const token = await getToken();
      await fn(token);
      notify(message);
      await loadOverview();
      onDataChanged();
    } catch (err: any) {
      setError(err?.message || 'Action could not be completed.');
    }
  };

  const askDelete = (title: string, description: string, endpoint: string) => {
    setConfirmDialog({
      title,
      description,
      onConfirm: async () => {
        setConfirmDialog(null);
        await runAdminMutation(
          async (token) => {
            await apiFetch(endpoint, { method: 'DELETE' }, token);
          },
          `Deleted: ${title}`
        );
      },
    });
  };

  const handleCreateArticle = async (e: React.FormEvent, forcedSection?: 'tech' | 'gaming') => {
    e.preventDefault();
    const section = forcedSection || articleForm.section;
    await runAdminMutation(async (token) => {
      await apiFetch(
        '/api/admin/articles',
        {
          method: 'POST',
          body: JSON.stringify({
            ...articleForm,
            section,
            categoryId: articleForm.categoryId || null,
            externalUrl: articleForm.externalUrl.trim() || null,
          }),
        },
        token
      );
      setArticleForm({
        title: '',
        section: 'radar',
        excerpt: '',
        content: '',
        categoryId: '',
        externalUrl: '',
        status: 'published',
      });
    }, 'Article published to database.');
  };

  const handleCreateTool = async (e: React.FormEvent) => {
    e.preventDefault();
    const features = toolForm.featuresText
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
    await runAdminMutation(async (token) => {
      await apiFetch(
        '/api/admin/ai-tools',
        {
          method: 'POST',
          body: JSON.stringify({
            name: toolForm.name,
            description: toolForm.description,
            categoryId: toolForm.categoryId || null,
            officialUrl: toolForm.officialUrl,
            pricingType: toolForm.pricingType,
            features,
          }),
        },
        token
      );
      setToolForm({
        name: '',
        description: '',
        categoryId: '',
        officialUrl: '',
        pricingType: 'Freemium',
        featuresText: '',
      });
    }, 'AI tool added to directory.');
  };

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAdminMutation(async (token) => {
      await apiFetch(
        '/api/admin/games',
        {
          method: 'POST',
          body: JSON.stringify(gameForm),
        },
        token
      );
      setGameForm({
        name: '',
        genre: 'RPG',
        platform: 'PC',
        officialUrl: '',
        description: '',
        reviewSummary: '',
      });
    }, 'Game added to Gaming Universe.');
  };

  const handleCreateQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    const objectives = questForm.objectivesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    await runAdminMutation(async (token) => {
      await apiFetch(
        '/api/admin/challenges',
        {
          method: 'POST',
          body: JSON.stringify({
            title: questForm.title,
            difficulty: questForm.difficulty,
            categoryId: questForm.categoryId || null,
            estimatedMinutes: Number(questForm.estimatedMinutes) || 45,
            description: questForm.description,
            objectives,
            instructions: questForm.instructions,
          }),
        },
        token
      );
      setQuestForm({
        title: '',
        difficulty: 'Beginner',
        categoryId: '',
        estimatedMinutes: 45,
        description: '',
        objectivesText: '',
        instructions: '',
      });
    }, 'Skill Quest challenge created.');
  };

  const handleCreateDrop = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAdminMutation(async (token) => {
      await apiFetch(
        '/api/admin/weekly-drops',
        {
          method: 'POST',
          body: JSON.stringify({
            ...dropForm,
            issueNumber: Number(dropForm.issueNumber) || 13,
          }),
        },
        token
      );
      setDropForm((prev) => ({ ...prev, title: '', summary: '', url: '', highlightNote: '' }));
    }, 'Weekly Drop slot saved.');
  };

  const radarAndCreatorArticles = (data?.articles || []).filter(
    (a) => a.section === 'radar' || a.section === 'creator'
  );
  const techArticles = (data?.articles || []).filter((a) => a.section === 'tech');
  const gamingArticles = (data?.articles || []).filter((a) => a.section === 'gaming');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="border-b border-[#E6E4EE] pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-violet-700 mb-1">Protected CMS &amp; Moderation</p>
          <h1 className="text-3xl font-display font-bold text-[#111019]">
            ZanFest Admin Console
          </h1>
        </div>
        <div className="text-xs text-[#6B6780] font-mono">
          Signed in as {profile.email}
        </div>
      </div>

      {statusBanner && (
        <div
          role="status"
          className="mb-6 p-3.5 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}
      {error && (
        <div className="mb-6 p-3.5 bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3">
          <nav aria-label="Admin sections" className="bg-white border border-[#E6E4EE] p-2 space-y-1">
            {ADMIN_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full text-left px-3 py-2.5 text-xs font-medium transition-colors flex items-center justify-between ${
                  tab === item.id
                    ? 'bg-[#111019] text-white'
                    : 'text-[#4B485E] hover:bg-[#F3F2F7] hover:text-[#111019]'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'submissions' && (data?.counts.pendingProjects || 0) > 0 && (
                  <span className="font-mono text-violet-400 tabular-nums">
                    {data?.counts.pendingProjects}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {loading && !data ? (
            <div className="h-64 bg-[#EFEFF5] animate-pulse" />
          ) : (
            <>
              {/* 1. OVERVIEW */}
              {tab === 'overview' && data && (
                <div className="space-y-8">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: 'Articles', value: data.counts.articles },
                      { label: 'AI Tools', value: data.counts.aiTools },
                      { label: 'Games', value: data.counts.games },
                      { label: 'Pending Showcase', value: data.counts.pendingProjects },
                      { label: 'Skill Quests', value: data.counts.challenges },
                      { label: 'Weekly Drop Slots', value: data.counts.weeklyDrops },
                      { label: 'Active Subscribers', value: data.counts.subscribers },
                      { label: 'Registered Users', value: data.counts.users },
                    ].map((stat) => (
                      <div key={stat.label} className="bg-white border border-[#E6E4EE] p-4">
                        <div className="text-2xl font-mono font-semibold text-[#111019] tabular-nums">
                          {stat.value}
                        </div>
                        <div className="text-xs text-[#6B6780] mt-1">{stat.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Audit Trail */}
                  <section className="bg-white border border-[#E6E4EE] p-6">
                    <h2 className="text-lg font-display font-semibold text-[#111019] mb-4">
                      Recent Content &amp; Security Audit Log
                    </h2>
                    {data.auditLogs.length === 0 ? (
                      <p className="text-xs text-[#6B6780]">No administrative actions recorded yet.</p>
                    ) : (
                      <ul className="divide-y divide-[#EFEFF5] text-xs">
                        {data.auditLogs.slice(0, 12).map((log) => (
                          <li key={log.id} className="py-3 flex items-start justify-between gap-4">
                            <div>
                              <span className="font-mono text-violet-700 uppercase mr-2">
                                {log.action}
                              </span>
                              <span className="text-[#111019] font-medium">{log.summary}</span>
                              <div className="text-[#6B6780] mt-0.5">{log.actorEmail}</div>
                            </div>
                            <span className="font-mono text-[#6B6780] shrink-0 tabular-nums">
                              {new Date(log.createdAt).toLocaleDateString()}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* Contact Inbox */}
                  <section className="bg-white border border-[#E6E4EE] p-6">
                    <h2 className="text-lg font-display font-semibold text-[#111019] mb-4">
                      Contact Desk Messages ({data.messages.length})
                    </h2>
                    {data.messages.length === 0 ? (
                      <p className="text-xs text-[#6B6780]">No contact messages received yet.</p>
                    ) : (
                      <ul className="divide-y divide-[#EFEFF5] text-xs">
                        {data.messages.map((m) => (
                          <li key={m.id} className="py-3 flex items-start justify-between gap-4">
                            <div>
                              <div className="font-semibold text-[#111019]">{m.subject}</div>
                              <div className="text-[#6B6780]">
                                {m.name} ({m.email}) · Status: {m.status}
                              </div>
                              <p className="text-[#4B485E] mt-1">{m.message}</p>
                            </div>
                            {m.status !== 'resolved' && (
                              <button
                                type="button"
                                onClick={() =>
                                  runAdminMutation(async (token) => {
                                    await apiFetch(
                                      `/api/admin/messages/${m.id}`,
                                      { method: 'PATCH', body: JSON.stringify({ status: 'resolved' }) },
                                      token
                                    );
                                  }, 'Message marked resolved.')
                                }
                                className="px-2.5 py-1 border border-[#D9D6E6] hover:border-violet-600 text-xs shrink-0"
                              >
                                Resolve
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              )}

              {/* 2. ARTICLE MANAGEMENT (Radar & Creator) */}
              {tab === 'articles' && data && (
                <div className="space-y-6">
                  <form
                    onSubmit={(e) => handleCreateArticle(e)}
                    className="bg-white border border-[#E6E4EE] p-6 space-y-4"
                  >
                    <h2 className="text-lg font-display font-semibold text-[#111019] flex items-center gap-2">
                      <Plus className="w-4 h-4 text-violet-700" />
                      <span>New Radar or Creator Article</span>
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Article title"
                        value={articleForm.title}
                        onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <select
                        value={articleForm.section}
                        onChange={(e) =>
                          setArticleForm({ ...articleForm, section: e.target.value as any })
                        }
                        className="px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                      >
                        <option value="radar">ZanFest Radar</option>
                        <option value="creator">Creator Toolkit Guide</option>
                        <option value="tech">Tech Arena</option>
                        <option value="gaming">Gaming Universe</option>
                      </select>
                      <select
                        value={articleForm.categoryId}
                        onChange={(e) =>
                          setArticleForm({ ...articleForm, categoryId: e.target.value })
                        }
                        className="px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                      >
                        <option value="">Category (optional)</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.section}: {c.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="url"
                        placeholder="External source URL (optional https://...)"
                        value={articleForm.externalUrl}
                        onChange={(e) =>
                          setArticleForm({ ...articleForm, externalUrl: e.target.value })
                        }
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Concise excerpt (min 10 characters)"
                      value={articleForm.excerpt}
                      onChange={(e) => setArticleForm({ ...articleForm, excerpt: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <textarea
                      rows={4}
                      required
                      placeholder="Full article content..."
                      value={articleForm.content}
                      onChange={(e) => setArticleForm({ ...articleForm, content: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700"
                    >
                      Save Article
                    </button>
                  </form>

                  <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                    {radarAndCreatorArticles.map((a) => (
                      <div key={a.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <div className="font-semibold text-sm text-[#111019]">{a.title}</div>
                          <div className="text-[#6B6780] mt-0.5 capitalize">
                            {a.section} · {a.status} · {a.authorName}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              runAdminMutation(async (token) => {
                                const next = a.status === 'published' ? 'draft' : 'published';
                                await apiFetch(
                                  `/api/admin/articles/${a.id}`,
                                  { method: 'PATCH', body: JSON.stringify({ status: next }) },
                                  token
                                );
                              }, 'Article status updated.')
                            }
                            className="px-3 py-1.5 border border-[#D9D6E6] hover:border-violet-600"
                          >
                            {a.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askDelete(
                                a.title,
                                'Permanently delete this article from PostgreSQL?',
                                `/api/admin/articles/${a.id}`
                              )
                            }
                            aria-label={`Delete ${a.title}`}
                            className="p-1.5 text-[#8A869E] hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. AI TOOLS MANAGEMENT */}
              {tab === 'ai_tools' && data && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateTool}
                    className="bg-white border border-[#E6E4EE] p-6 space-y-4"
                  >
                    <h2 className="text-lg font-display font-semibold text-[#111019]">
                      Add Verified AI Tool
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Tool name"
                        value={toolForm.name}
                        onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <input
                        type="url"
                        required
                        placeholder="Official URL (https://...)"
                        value={toolForm.officialUrl}
                        onChange={(e) => setToolForm({ ...toolForm, officialUrl: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <select
                        value={toolForm.categoryId}
                        onChange={(e) => setToolForm({ ...toolForm, categoryId: e.target.value })}
                        className="px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                      >
                        <option value="">Select AI category</option>
                        {categories
                          .filter((c) => c.section === 'ai')
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                      <select
                        value={toolForm.pricingType}
                        onChange={(e) =>
                          setToolForm({ ...toolForm, pricingType: e.target.value as any })
                        }
                        className="px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                      >
                        <option value="Free">Free</option>
                        <option value="Freemium">Freemium</option>
                        <option value="Paid">Paid</option>
                        <option value="Open Source">Open Source</option>
                        <option value="Pricing on site">Pricing on site</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      required
                      placeholder="Verified editorial description..."
                      value={toolForm.description}
                      onChange={(e) => setToolForm({ ...toolForm, description: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <input
                      type="text"
                      placeholder="Key features (comma separated)"
                      value={toolForm.featuresText}
                      onChange={(e) => setToolForm({ ...toolForm, featuresText: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700"
                    >
                      Add AI Tool
                    </button>
                  </form>

                  <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                    {data.aiTools.map((t) => (
                      <div key={t.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <div className="font-semibold text-sm text-[#111019]">{t.name}</div>
                          <div className="text-[#6B6780] mt-0.5">
                            {t.pricingType} · {t.status} · {t.officialUrl}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              runAdminMutation(async (token) => {
                                const next = t.status === 'published' ? 'draft' : 'published';
                                await apiFetch(
                                  `/api/admin/ai-tools/${t.id}`,
                                  { method: 'PATCH', body: JSON.stringify({ status: next }) },
                                  token
                                );
                              }, 'AI tool status updated.')
                            }
                            className="px-3 py-1.5 border border-[#D9D6E6] hover:border-violet-600"
                          >
                            {t.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askDelete(
                                t.name,
                                'Remove this AI tool from the directory?',
                                `/api/admin/ai-tools/${t.id}`
                              )
                            }
                            aria-label={`Delete ${t.name}`}
                            className="p-1.5 text-[#8A869E] hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. GAMING CONTENT MANAGEMENT */}
              {tab === 'gaming' && data && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateGame}
                    className="bg-white border border-[#E6E4EE] p-6 space-y-4"
                  >
                    <h2 className="text-lg font-display font-semibold text-[#111019]">
                      Add Game to Gaming Universe
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Game title"
                        value={gameForm.name}
                        onChange={(e) => setGameForm({ ...gameForm, name: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Genre (e.g., RPG, Strategy)"
                        value={gameForm.genre}
                        onChange={(e) => setGameForm({ ...gameForm, genre: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Platforms (e.g., PC, PS5)"
                        value={gameForm.platform}
                        onChange={(e) => setGameForm({ ...gameForm, platform: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <input
                        type="url"
                        required
                        placeholder="Official URL (https://...)"
                        value={gameForm.officialUrl}
                        onChange={(e) => setGameForm({ ...gameForm, officialUrl: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      placeholder="Game description..."
                      value={gameForm.description}
                      onChange={(e) => setGameForm({ ...gameForm, description: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <input
                      type="text"
                      placeholder="Editorial review note"
                      value={gameForm.reviewSummary}
                      onChange={(e) => setGameForm({ ...gameForm, reviewSummary: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700"
                    >
                      Save Game
                    </button>
                  </form>

                  <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                    {data.games.map((g) => (
                      <div key={g.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <div className="font-semibold text-sm text-[#111019]">{g.name}</div>
                          <div className="text-[#6B6780] mt-0.5">
                            {g.genre} · {g.platform} · {g.status}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              runAdminMutation(async (token) => {
                                const next = g.status === 'published' ? 'draft' : 'published';
                                await apiFetch(
                                  `/api/admin/games/${g.id}`,
                                  { method: 'PATCH', body: JSON.stringify({ status: next }) },
                                  token
                                );
                              }, 'Game status updated.')
                            }
                            className="px-3 py-1.5 border border-[#D9D6E6] hover:border-violet-600"
                          >
                            {g.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askDelete(
                                g.name,
                                'Delete this game entry permanently?',
                                `/api/admin/games/${g.id}`
                              )
                            }
                            aria-label={`Delete ${g.name}`}
                            className="p-1.5 text-[#8A869E] hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {gamingArticles.length > 0 && (
                    <div className="bg-white border border-[#E6E4EE] p-5">
                      <h3 className="text-sm font-semibold text-[#111019] mb-3">
                        Gaming Guides &amp; News ({gamingArticles.length})
                      </h3>
                      <div className="divide-y divide-[#EFEFF5]">
                        {gamingArticles.map((ga) => (
                          <div key={ga.id} className="py-2.5 flex items-center justify-between text-xs">
                            <span className="font-medium text-[#111019]">{ga.title}</span>
                            <span className="text-[#6B6780] capitalize">{ga.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 5. TECHNOLOGY CONTENT MANAGEMENT */}
              {tab === 'tech' && data && (
                <div className="space-y-6">
                  <form
                    onSubmit={(e) => handleCreateArticle(e, 'tech')}
                    className="bg-white border border-[#E6E4EE] p-6 space-y-4"
                  >
                    <h2 className="text-lg font-display font-semibold text-[#111019]">
                      Publish Tech Arena Guide
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Guide headline"
                        value={articleForm.title}
                        onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <select
                        value={articleForm.categoryId}
                        onChange={(e) =>
                          setArticleForm({ ...articleForm, categoryId: e.target.value })
                        }
                        className="px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                      >
                        <option value="">Select Tech Arena category</option>
                        {categories
                          .filter((c) => c.section === 'tech')
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Summary excerpt"
                      value={articleForm.excerpt}
                      onChange={(e) => setArticleForm({ ...articleForm, excerpt: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <textarea
                      rows={4}
                      required
                      placeholder="Full hardware/software guide body..."
                      value={articleForm.content}
                      onChange={(e) => setArticleForm({ ...articleForm, content: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700"
                    >
                      Publish Tech Guide
                    </button>
                  </form>

                  <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                    {techArticles.map((a) => (
                      <div key={a.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <div className="font-semibold text-sm text-[#111019]">{a.title}</div>
                          <div className="text-[#6B6780] mt-0.5 capitalize">
                            {a.status} · {a.readTimeMinutes} min read
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              runAdminMutation(async (token) => {
                                const next = a.status === 'published' ? 'draft' : 'published';
                                await apiFetch(
                                  `/api/admin/articles/${a.id}`,
                                  { method: 'PATCH', body: JSON.stringify({ status: next }) },
                                  token
                                );
                              }, 'Tech guide updated.')
                            }
                            className="px-3 py-1.5 border border-[#D9D6E6] hover:border-violet-600"
                          >
                            {a.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askDelete(
                                a.title,
                                'Delete this Tech Arena guide permanently?',
                                `/api/admin/articles/${a.id}`
                              )
                            }
                            aria-label={`Delete ${a.title}`}
                            className="p-1.5 text-[#8A869E] hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. CREATOR SUBMISSIONS MODERATION */}
              {tab === 'submissions' && data && (
                <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                  <div className="p-5">
                    <h2 className="text-lg font-display font-semibold text-[#111019]">
                      Creator Showcase Moderation Queue ({data.projects.length})
                    </h2>
                    <p className="text-xs text-[#6B6780]">
                      Approve verified projects to publish them to the public Creator Showcase.
                    </p>
                  </div>
                  {data.projects.map((p) => (
                    <div
                      key={p.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-sm text-[#111019]">{p.title}</div>
                        <div className="text-[#6B6780] mt-0.5">
                          By {p.creatorName} · Status:{' '}
                          <span className="font-mono capitalize text-[#111019]">
                            {p.moderationStatus}
                          </span>
                        </div>
                        <p className="text-[#4B485E] mt-1 max-w-xl">{p.description}</p>
                        <a
                          href={p.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-violet-700 underline mt-1 inline-block"
                        >
                          {p.projectUrl}
                        </a>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            runAdminMutation(async (token) => {
                              await apiFetch(
                                `/api/admin/projects/${p.id}`,
                                { method: 'PATCH', body: JSON.stringify({ moderationStatus: 'approved' }) },
                                token
                              );
                            }, `Approved "${p.title}".`)
                          }
                          className="px-3 py-1.5 bg-emerald-700 text-white hover:bg-emerald-800"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAdminMutation(async (token) => {
                              await apiFetch(
                                `/api/admin/projects/${p.id}`,
                                { method: 'PATCH', body: JSON.stringify({ moderationStatus: 'rejected' }) },
                                token
                              );
                            }, `Rejected "${p.title}".`)
                          }
                          className="px-3 py-1.5 border border-[#D9D6E6] text-[#4B485E] hover:border-red-600 hover:text-red-700"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askDelete(
                              p.title,
                              'Permanently delete this creator project submission?',
                              `/api/admin/projects/${p.id}`
                            )
                          }
                          aria-label={`Delete ${p.title}`}
                          className="p-1.5 text-[#8A869E] hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 7. SKILL QUEST MANAGEMENT */}
              {tab === 'quests' && data && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateQuest}
                    className="bg-white border border-[#E6E4EE] p-6 space-y-4"
                  >
                    <h2 className="text-lg font-display font-semibold text-[#111019]">
                      Create Skill Quest Challenge
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Challenge title"
                        value={questForm.title}
                        onChange={(e) => setQuestForm({ ...questForm, title: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6] md:col-span-2"
                      />
                      <select
                        value={questForm.difficulty}
                        onChange={(e) =>
                          setQuestForm({ ...questForm, difficulty: e.target.value as any })
                        }
                        className="px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                      <select
                        value={questForm.categoryId}
                        onChange={(e) =>
                          setQuestForm({ ...questForm, categoryId: e.target.value })
                        }
                        className="px-3 py-2 text-sm bg-white border border-[#D9D6E6] md:col-span-2"
                      >
                        <option value="">Select skill category</option>
                        {categories
                          .filter((c) => c.section === 'skill')
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                      <input
                        type="number"
                        min={10}
                        max={240}
                        value={questForm.estimatedMinutes}
                        onChange={(e) =>
                          setQuestForm({ ...questForm, estimatedMinutes: Number(e.target.value) })
                        }
                        className="px-3 py-2 text-sm border border-[#D9D6E6] font-mono"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Short description"
                      value={questForm.description}
                      onChange={(e) => setQuestForm({ ...questForm, description: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <textarea
                      rows={2}
                      placeholder="Learning objectives (one per line)"
                      value={questForm.objectivesText}
                      onChange={(e) =>
                        setQuestForm({ ...questForm, objectivesText: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <textarea
                      rows={3}
                      required
                      placeholder="Step-by-step challenge instructions..."
                      value={questForm.instructions}
                      onChange={(e) => setQuestForm({ ...questForm, instructions: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700"
                    >
                      Save Challenge
                    </button>
                  </form>

                  <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                    {data.challenges.map((q) => (
                      <div key={q.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <div className="font-semibold text-sm text-[#111019]">{q.title}</div>
                          <div className="text-[#6B6780] mt-0.5">
                            {q.difficulty} · {q.estimatedMinutes} min · {q.status}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              runAdminMutation(async (token) => {
                                const next = q.status === 'published' ? 'draft' : 'published';
                                await apiFetch(
                                  `/api/admin/challenges/${q.id}`,
                                  { method: 'PATCH', body: JSON.stringify({ status: next }) },
                                  token
                                );
                              }, 'Challenge status updated.')
                            }
                            className="px-3 py-1.5 border border-[#D9D6E6] hover:border-violet-600"
                          >
                            {q.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askDelete(
                                q.title,
                                'Delete this Skill Quest challenge?',
                                `/api/admin/challenges/${q.id}`
                              )
                            }
                            aria-label={`Delete ${q.title}`}
                            className="p-1.5 text-[#8A869E] hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. WEEKLY DROP MANAGEMENT */}
              {tab === 'weekly_drop' && data && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateDrop}
                    className="bg-white border border-[#E6E4EE] p-6 space-y-4"
                  >
                    <h2 className="text-lg font-display font-semibold text-[#111019]">
                      Add Weekly Drop Slot
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <input
                        type="number"
                        min={1}
                        required
                        value={dropForm.issueNumber}
                        onChange={(e) =>
                          setDropForm({ ...dropForm, issueNumber: Number(e.target.value) })
                        }
                        className="px-3 py-2 text-sm border border-[#D9D6E6] font-mono"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Issue label (e.g., Issue 13 · Dec 2026)"
                        value={dropForm.weekLabel}
                        onChange={(e) => setDropForm({ ...dropForm, weekLabel: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <select
                        value={dropForm.slotType}
                        onChange={(e) =>
                          setDropForm({ ...dropForm, slotType: e.target.value as any })
                        }
                        className="px-3 py-2 text-sm bg-white border border-[#D9D6E6]"
                      >
                        <option value="ai">01. AI Discovery</option>
                        <option value="gaming">02. Gaming Discovery</option>
                        <option value="technology">03. Technology Discovery</option>
                        <option value="website">04. Useful Website</option>
                        <option value="learning">05. Learning Resource</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Discovery title"
                        value={dropForm.title}
                        onChange={(e) => setDropForm({ ...dropForm, title: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                      <input
                        type="url"
                        required
                        placeholder="Official URL (https://...)"
                        value={dropForm.url}
                        onChange={(e) => setDropForm({ ...dropForm, url: e.target.value })}
                        className="px-3 py-2 text-sm border border-[#D9D6E6]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      placeholder="Editorial summary..."
                      value={dropForm.summary}
                      onChange={(e) => setDropForm({ ...dropForm, summary: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <input
                      type="text"
                      placeholder="Why it made the drop (optional editorial note)"
                      value={dropForm.highlightNote}
                      onChange={(e) => setDropForm({ ...dropForm, highlightNote: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700"
                    >
                      Save Weekly Drop Pick
                    </button>
                  </form>

                  <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                    {data.weeklyDrops.map((d) => (
                      <div key={d.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <div className="font-semibold text-sm text-[#111019]">{d.title}</div>
                          <div className="text-[#6B6780] mt-0.5 capitalize">
                            Issue #{d.issueNumber} · {d.slotType} · {d.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            askDelete(
                              d.title,
                              'Remove this pick from The Weekly Drop?',
                              `/api/admin/weekly-drops/${d.id}`
                            )
                          }
                          aria-label={`Delete ${d.title}`}
                          className="p-1.5 text-[#8A869E] hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 9. NEWSLETTER MANAGEMENT */}
              {tab === 'newsletter' && data && (
                <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                  <div className="p-5">
                    <h2 className="text-lg font-display font-semibold text-[#111019]">
                      Newsletter Subscribers ({data.subscribers.length})
                    </h2>
                  </div>
                  {data.subscribers.length === 0 ? (
                    <div className="p-6 text-xs text-[#6B6780]">No subscribers yet.</div>
                  ) : (
                    data.subscribers.map((sub) => (
                      <div key={sub.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <div className="font-semibold text-[#111019]">{sub.email}</div>
                          <div className="text-[#6B6780] capitalize">{sub.subscriptionStatus}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              runAdminMutation(async (token) => {
                                const next =
                                  sub.subscriptionStatus === 'active' ? 'unsubscribed' : 'active';
                                await apiFetch(
                                  `/api/admin/newsletter/${sub.id}`,
                                  { method: 'PATCH', body: JSON.stringify({ subscriptionStatus: next }) },
                                  token
                                );
                              }, 'Subscriber status updated.')
                            }
                            className="px-3 py-1.5 border border-[#D9D6E6]"
                          >
                            {sub.subscriptionStatus === 'active' ? 'Unsubscribe' : 'Reactivate'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askDelete(
                                sub.email,
                                'Remove this email from the newsletter list?',
                                `/api/admin/newsletter/${sub.id}`
                              )
                            }
                            aria-label={`Delete subscriber ${sub.email}`}
                            className="p-1.5 text-[#8A869E] hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 10. USER MANAGEMENT */}
              {tab === 'users' && data && (
                <div className="bg-white border border-[#E6E4EE] divide-y divide-[#EFEFF5]">
                  <div className="p-5">
                    <h2 className="text-lg font-display font-semibold text-[#111019]">
                      Registered Members &amp; Roles ({data.users.length})
                    </h2>
                  </div>
                  {data.users.map((u) => (
                    <div key={u.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <div className="font-semibold text-sm text-[#111019]">{u.displayName}</div>
                        <div className="text-[#6B6780]">{u.email}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono capitalize text-violet-700">{u.role}</span>
                        {u.id !== profile.id && (
                          <button
                            type="button"
                            onClick={() =>
                              runAdminMutation(async (token) => {
                                const nextRole = u.role === 'admin' ? 'member' : 'admin';
                                await apiFetch(
                                  `/api/admin/users/${u.id}/role`,
                                  { method: 'PATCH', body: JSON.stringify({ role: nextRole }) },
                                  token
                                );
                              }, `Updated role for ${u.email}.`)
                            }
                            className="px-3 py-1.5 border border-[#D9D6E6] hover:border-violet-600"
                          >
                            {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Destructive Confirmation Modal */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 bg-[#111019]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm destructive action"
        >
          <div className="w-full max-w-md bg-white border border-[#E6E4EE] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-3">
              <h2 className="text-lg font-display font-semibold text-[#111019]">
                Confirm Deletion
              </h2>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                aria-label="Cancel deletion"
                className="text-[#6B6780] hover:text-[#111019]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#4B485E] mb-2">{confirmDialog.description}</p>
            <p className="text-xs font-mono text-[#111019] bg-[#FAFAFC] border border-[#EFEFF5] p-2.5 mb-6">
              {confirmDialog.title}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 border border-[#D9D6E6] text-xs font-medium text-[#111019]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 bg-red-700 text-white text-xs font-medium hover:bg-red-800"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
