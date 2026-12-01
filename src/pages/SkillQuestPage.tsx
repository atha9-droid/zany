import React, { useEffect, useState } from 'react';
import { Bookmark, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Category, SkillChallenge } from '../types/zanfest';
import { calculateCompletionPercent } from '../utils/validation';

interface SkillQuestPageProps {
  categories: Category[];
  isBookmarked: (type: string, id: string) => boolean;
  onToggleBookmark: (type: 'challenge', id: string) => void;
}

const DIFFICULTIES = ['all', 'Beginner', 'Intermediate', 'Advanced'];

export const SkillQuestPage: React.FC<SkillQuestPageProps> = ({
  categories,
  isBookmarked,
  onToggleBookmark,
}) => {
  const { profile, getToken, openAuthModal } = useAuth();
  const skillCategories = categories.filter((c) => c.section === 'skill');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [challenges, setChallenges] = useState<SkillChallenge[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [localProgress, setLocalProgress] = useState<
    Record<string, 'not_started' | 'in_progress' | 'completed'>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const token = await getToken();
        const params = new URLSearchParams();
        if (selectedCategory !== 'all') params.set('categoryId', selectedCategory);
        if (difficulty !== 'all') params.set('difficulty', difficulty);
        const rows = await apiFetch<SkillChallenge[]>(`/api/challenges?${params}`, {}, token);
        if (!cancelled) {
          setChallenges(rows);
          if (rows.length > 0 && !expandedId) setExpandedId(rows[0].id);
        }
      } catch (err) {
        console.error('Skill Quest load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedCategory, difficulty, profile, getToken]);

  const getStatus = (c: SkillChallenge): 'not_started' | 'in_progress' | 'completed' => {
    return localProgress[c.id] || c.userStatus || 'not_started';
  };

  const updateStatus = async (
    challengeId: string,
    nextStatus: 'not_started' | 'in_progress' | 'completed'
  ) => {
    setLocalProgress((prev) => ({ ...prev, [challengeId]: nextStatus }));
    if (!profile) return;

    setSavingId(challengeId);
    try {
      const token = await getToken();
      await apiFetch(
        `/api/progress/${challengeId}`,
        {
          method: 'PUT',
          body: JSON.stringify({ completionStatus: nextStatus }),
        },
        token
      );
      setChallenges((prev) =>
        prev.map((c) => (c.id === challengeId ? { ...c, userStatus: nextStatus } : c))
      );
    } catch (err) {
      console.error('Progress save error:', err);
    } finally {
      setSavingId(null);
    }
  };

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const completedCount = challenges.filter((c) => getStatus(c) === 'completed').length;
  const inProgressCount = challenges.filter((c) => getStatus(c) === 'in_progress').length;
  const pct = calculateCompletionPercent(completedCount, challenges.length);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-7">
          <p className="text-xs font-mono text-violet-700 mb-2">Interactive Learning</p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
            Skill Quest
          </h1>
          <p className="text-base text-[#4B485E] leading-relaxed max-w-2xl">
            Hands-on practical challenges across technology, coding, video editing, graphic design,
            digital marketing, and productivity. Track your progress step by step.
          </p>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E6E4EE] p-5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-[#111019]">Quest Progress</span>
            <span className="font-mono text-violet-700 tabular-nums">
              {completedCount}/{challenges.length} completed ({pct}%)
            </span>
          </div>
          <div className="w-full h-2 bg-[#EFEFF5] overflow-hidden mb-3">
            <div
              className="h-full bg-violet-700 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#6B6780]">
            <span className="tabular-nums">{inProgressCount} in progress</span>
            {!profile && (
              <button
                type="button"
                onClick={openAuthModal}
                className="text-violet-700 font-medium hover:underline"
              >
                Sign in to sync across devices
              </button>
            )}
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
            All Skills
          </button>
          {skillCategories.map((cat) => (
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

        <div className="flex items-center gap-1.5">
          {DIFFICULTIES.map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => setDifficulty(diff)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                difficulty === diff
                  ? 'bg-violet-700 text-white'
                  : 'text-[#4B485E] hover:bg-[#ECEAF4]'
              }`}
            >
              {diff === 'all' ? 'All Levels' : diff}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 bg-[#EFEFF5] animate-pulse" />
          ))}
        </div>
      ) : challenges.length === 0 ? (
        <div className="bg-white border border-[#E6E4EE] p-12 text-center">
          <p className="text-base font-medium text-[#111019]">
            No challenges match your current filter.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {challenges.map((quest) => {
            const status = getStatus(quest);
            const expanded = expandedId === quest.id;
            const steps = quest.instructions.split(/\n+/).filter(Boolean);

            return (
              <article key={quest.id} className="bg-white border border-[#E6E4EE]">
                <div className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="text-xs text-[#6B6780] mb-1.5 tabular-nums">
                      <span>{catMap.get(quest.categoryId || '') || 'Skill Quest'}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{quest.difficulty}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{quest.estimatedMinutes} min</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span
                        className={
                          status === 'completed'
                            ? 'text-emerald-700 font-semibold'
                            : status === 'in_progress'
                            ? 'text-violet-700 font-semibold'
                            : 'text-[#6B6780]'
                        }
                      >
                        {status === 'completed'
                          ? 'Completed'
                          : status === 'in_progress'
                          ? 'In Progress'
                          : 'Not Started'}
                      </span>
                    </div>

                    <h2 className="text-xl font-display font-semibold text-[#111019] mb-2">
                      {quest.title}
                    </h2>
                    <p className="text-sm text-[#4B485E] leading-relaxed max-w-3xl">
                      {quest.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={savingId === quest.id}
                      onClick={() =>
                        updateStatus(
                          quest.id,
                          status === 'not_started'
                            ? 'in_progress'
                            : status === 'in_progress'
                            ? 'completed'
                            : 'not_started'
                        )
                      }
                      className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        status === 'completed'
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : status === 'in_progress'
                          ? 'bg-violet-700 text-white hover:bg-violet-800'
                          : 'bg-[#111019] text-white hover:bg-violet-700'
                      }`}
                    >
                      {status === 'not_started'
                        ? 'Start Quest'
                        : status === 'in_progress'
                        ? 'Mark Completed'
                        : 'Completed (Reset)'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark('challenge', quest.id)}
                      aria-label={`Bookmark ${quest.title}`}
                      className={`p-2 border border-[#E6E4EE] ${
                        isBookmarked('challenge', quest.id)
                          ? 'text-violet-700 border-violet-300'
                          : 'text-[#6B6780] hover:text-[#111019]'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : quest.id)}
                      aria-expanded={expanded}
                      aria-label={`Toggle instructions for ${quest.title}`}
                      className="inline-flex items-center gap-1 px-3 py-2 border border-[#E6E4EE] text-xs font-medium text-[#111019] hover:border-[#111019]"
                    >
                      <span>Brief</span>
                      {expanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="px-6 pb-6 pt-5 border-t border-[#E6E4EE] bg-[#FAFAFC] grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-5">
                      <h3 className="text-xs font-mono uppercase tracking-wider text-violet-700 mb-3">
                        Learning Objectives
                      </h3>
                      <ul className="space-y-2">
                        {(quest.objectives || []).map((obj, idx) => (
                          <li key={idx} className="text-xs text-[#111019] flex items-start gap-2">
                            <Check
                              className="w-3.5 h-3.5 text-violet-700 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="lg:col-span-7">
                      <h3 className="text-xs font-mono uppercase tracking-wider text-[#6B6780] mb-3">
                        Actionable Steps
                      </h3>
                      <div className="space-y-2 text-sm text-[#353244] leading-relaxed">
                        {steps.map((step, idx) => (
                          <p key={idx}>{step}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
