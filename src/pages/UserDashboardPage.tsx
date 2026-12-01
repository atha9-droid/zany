import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, Check, LogOut, Shield, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { CreatorProject, HydratedBookmark, RouteId } from '../types/zanfest';

interface UserDashboardPageProps {
  onNavigate: (route: RouteId) => void;
  onOpenArticleSlug: (slug: string) => void;
  onBookmarkRemoved: (contentType: string, contentId: string) => void;
}

interface MePayload {
  stats: {
    bookmarksCount: number;
    completedChallenges: number;
    inProgressChallenges: number;
    submissionsCount: number;
  };
  submissions: CreatorProject[];
}

export const UserDashboardPage: React.FC<UserDashboardPageProps> = ({
  onNavigate,
  onOpenArticleSlug,
  onBookmarkRemoved,
}) => {
  const { profile, loading: authLoading, openAuthModal, logout, getToken, refreshProfile } =
    useAuth();

  const [meData, setMeData] = useState<MePayload | null>(null);
  const [bookmarks, setBookmarks] = useState<HydratedBookmark[]>([]);
  const [loading, setLoading] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setBio(profile.bio || '');

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const token = await getToken();
        const [meRes, bmRes] = await Promise.all([
          apiFetch<MePayload>('/api/me', {}, token),
          apiFetch<HydratedBookmark[]>('/api/bookmarks', {}, token),
        ]);
        if (!cancelled) {
          setMeData(meRes);
          setBookmarks(bmRes);
        }
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [profile, getToken]);

  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="h-48 bg-[#EFEFF5] animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-[#E6E4EE] p-8 sm:p-10 text-center">
          <p className="text-xs font-mono text-violet-700 mb-2">Protected Workspace</p>
          <h1 className="text-3xl font-display font-bold text-[#111019] mb-3">
            Sign in to access your ZanFest Dashboard
          </h1>
          <p className="text-sm text-[#4B485E] max-w-md mx-auto leading-relaxed mb-6">
            Save bookmarks across Radar, AI Hub, and Gaming Universe, track Skill Quest completion,
            sync your Productivity Zone tasks, and follow your Creator Showcase submissions.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-6 py-3 bg-[#111019] text-white text-sm font-medium hover:bg-violet-700 transition-colors"
          >
            Sign In or Register
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg(null);
    setSaving(true);
    try {
      const token = await getToken();
      await apiFetch(
        '/api/me',
        {
          method: 'PATCH',
          body: JSON.stringify({ displayName: displayName.trim(), bio: bio.trim() }),
        },
        token
      );
      await refreshProfile();
      setSaveMsg('Profile updated.');
    } catch (err: any) {
      setSaveMsg(err?.message || 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveBookmark = async (bm: HydratedBookmark) => {
    setBookmarks((prev) => prev.filter((item) => item.id !== bm.id));
    try {
      const token = await getToken();
      await apiFetch(
        '/api/bookmarks/toggle',
        {
          method: 'POST',
          body: JSON.stringify({ contentType: bm.contentType, contentId: bm.contentId }),
        },
        token
      );
      onBookmarkRemoved(bm.contentType, bm.contentId);
    } catch (err) {
      console.error('Remove bookmark error:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-violet-700 mb-1">Member Dashboard</p>
          <h1 className="text-3xl font-display font-bold text-[#111019]">
            Welcome, {profile.displayName}
          </h1>
          <p className="text-xs text-[#6B6780] mt-1">
            {profile.email} · Role: <span className="capitalize font-medium text-[#111019]">{profile.role}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          {profile.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-700 text-white text-xs font-medium hover:bg-violet-800"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Console</span>
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#D9D6E6] text-xs font-medium text-[#111019] hover:border-[#111019]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          { label: 'Saved Bookmarks', value: bookmarks.length },
          { label: 'Quests Completed', value: meData?.stats.completedChallenges ?? 0 },
          { label: 'Quests In Progress', value: meData?.stats.inProgressChallenges ?? 0 },
          { label: 'Showcase Submissions', value: meData?.stats.submissionsCount ?? 0 },
        ].map((metric) => (
          <div key={metric.label} className="bg-white border border-[#E6E4EE] p-5">
            <div className="text-2xl font-mono font-semibold text-[#111019] tabular-nums">
              {metric.value}
            </div>
            <div className="text-xs text-[#6B6780] mt-1">{metric.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Saved Bookmarks */}
        <section className="lg:col-span-7 bg-white border border-[#E6E4EE] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-display font-semibold text-[#111019] flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-violet-700" aria-hidden="true" />
              <span>Saved Bookmarks</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('radar')}
              className="text-xs font-medium text-violet-700 hover:underline"
            >
              Explore more
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div key={n} className="h-16 bg-[#EFEFF5] animate-pulse" />
              ))}
            </div>
          ) : bookmarks.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[#D9D6E6]">
              <p className="text-sm font-medium text-[#111019] mb-1">No bookmarks saved yet</p>
              <p className="text-xs text-[#6B6780]">
                Save articles, AI tools, games, or Skill Quests as you browse ZanFest.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFEFF5]">
              {bookmarks.map((bm) => (
                <li key={bm.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-[#6B6780] capitalize mb-0.5">
                      {bm.contentType.replace('_', ' ')}
                    </div>
                    <div className="text-sm font-semibold text-[#111019]">
                      {bm.item?.title || 'Saved discovery'}
                    </div>
                    {bm.item?.subtitle && (
                      <p className="text-xs text-[#4B485E] line-clamp-1 mt-0.5">
                        {bm.item.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {bm.item?.slug && bm.contentType === 'article' && (
                      <button
                        type="button"
                        onClick={() => onOpenArticleSlug(bm.item!.slug!)}
                        className="text-xs font-medium text-violet-700 hover:underline"
                      >
                        Read
                      </button>
                    )}
                    {bm.item?.url && (
                      <a
                        href={bm.item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${bm.item.title}`}
                        className="p-1.5 text-[#6B6780] hover:text-violet-700"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveBookmark(bm)}
                      aria-label={`Remove bookmark ${bm.item?.title || ''}`}
                      className="p-1.5 text-[#8A869E] hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Creator Submissions Status */}
          {meData && meData.submissions.length > 0 && (
            <div className="mt-8 pt-6 border-t border-[#E6E4EE]">
              <h3 className="text-base font-display font-semibold text-[#111019] mb-3">
                Your Creator Showcase Submissions
              </h3>
              <ul className="divide-y divide-[#EFEFF5]">
                {meData.submissions.map((sub) => (
                  <li key={sub.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="font-semibold text-[#111019]">{sub.title}</div>
                      <div className="text-[#6B6780]">{sub.projectUrl}</div>
                    </div>
                    <span
                      className={`font-mono capitalize ${
                        sub.moderationStatus === 'approved'
                          ? 'text-emerald-700'
                          : sub.moderationStatus === 'rejected'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {sub.moderationStatus}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Profile Settings */}
        <section className="lg:col-span-5 bg-white border border-[#E6E4EE] p-6 h-fit">
          <h2 className="text-xl font-display font-semibold text-[#111019] mb-4">
            Profile Details
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-[#111019] mb-1">
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                minLength={2}
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
              />
            </div>
            <div>
              <label htmlFor="profile-bio" className="block text-xs font-medium text-[#111019] mb-1">
                Short Bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell the community what you build or learn..."
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700 transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            {saveMsg && (
              <p className="text-xs text-emerald-700 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>{saveMsg}</span>
              </p>
            )}
          </form>
        </section>
      </div>
    </div>
  );
};
