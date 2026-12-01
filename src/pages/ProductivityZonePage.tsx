import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { ProductivityItem } from '../types/zanfest';
import {
  analyzeTextMetrics,
  calculateCompletionPercent,
  calculateFreelanceRate,
  calculateStudyPlan,
} from '../utils/validation';

const DEFAULT_TASKS: ProductivityItem[] = [
  {
    id: 'local-t1',
    itemType: 'task',
    title: 'Review Skill Quest TypeScript validation steps',
    details: '45 min focus block',
    targetValue: 1,
    currentValue: 0,
    completed: false,
    dueLabel: 'Today',
  },
  {
    id: 'local-t2',
    itemType: 'task',
    title: 'Outline weekly editorial video script',
    details: 'Draft hook & 3 takeaways',
    targetValue: 1,
    currentValue: 1,
    completed: true,
    dueLabel: 'Done',
  },
];

const DEFAULT_GOALS: ProductivityItem[] = [
  {
    id: 'local-g1',
    itemType: 'goal',
    title: 'Complete 6 Skill Quest challenges this month',
    details: 'Digital Craft Track',
    targetValue: 6,
    currentValue: 2,
    completed: false,
    dueLabel: 'This Month',
  },
  {
    id: 'local-g2',
    itemType: 'goal',
    title: 'Publish 4 portfolio case studies',
    details: 'Creator Showcase',
    targetValue: 4,
    currentValue: 1,
    completed: false,
    dueLabel: 'Quarter',
  },
];

const PRODUCTIVITY_RESOURCES = [
  {
    name: 'Notion',
    desc: 'Connected docs, sprint boards, and personal knowledge wikis.',
    url: 'https://www.notion.so/',
  },
  {
    name: 'Linear',
    desc: 'Keyboard-first issue tracking and milestone planning for software builders.',
    url: 'https://linear.app/',
  },
  {
    name: 'Anki',
    desc: 'Open-source spaced repetition flashcards for deep technical retention.',
    url: 'https://apps.ankiweb.net/',
  },
  {
    name: 'Excalidraw',
    desc: 'Fast virtual whiteboard for architecture diagrams and rough sketches.',
    url: 'https://excalidraw.com/',
  },
];

export const ProductivityZonePage: React.FC = () => {
  const { profile, getToken, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<'tasks' | 'planner' | 'wordcounter' | 'calculators'>(
    'tasks'
  );

  // Tasks & Goals
  const [items, setItems] = useState<ProductivityItem[]>([...DEFAULT_TASKS, ...DEFAULT_GOALS]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('Today');
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState(10);

  // Study Planner
  const [studySubject, setStudySubject] = useState('System Architecture & PostgreSQL');
  const [targetStudyMinutes, setTargetStudyMinutes] = useState(120);
  const [focusBlock, setFocusBlock] = useState(25);
  const [breakBlock, setBreakBlock] = useState(5);

  // Word Counter
  const [draftText, setDraftText] = useState(
    'ZanFest combines curated digital discovery with practical everyday utilities. Paste an essay, video script, or study summary here to inspect live word count, sentence pacing, and estimated reading or speaking time.'
  );

  // Freelance Rate Calculator
  const [annualGoal, setAnnualGoal] = useState(80000);
  const [billableHours, setBillableHours] = useState(25);
  const [workingWeeks, setWorkingWeeks] = useState(46);
  const [overheadPct, setOverheadPct] = useState(25);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const serverItems = await apiFetch<ProductivityItem[]>('/api/productivity', {}, token);
        if (!cancelled && serverItems.length > 0) {
          setItems(serverItems);
        }
      } catch (err) {
        console.error('Load productivity error:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile, getToken]);

  const tasks = items.filter((i) => i.itemType === 'task');
  const goals = items.filter((i) => i.itemType === 'goal');

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;

    if (profile) {
      try {
        const token = await getToken();
        const created = await apiFetch<ProductivityItem>(
          '/api/productivity',
          {
            method: 'POST',
            body: JSON.stringify({
              itemType: 'task',
              title,
              dueLabel: newTaskDue.trim() || 'Today',
            }),
          },
          token
        );
        setItems((prev) => [created, ...prev]);
        setNewTaskTitle('');
        return;
      } catch (err) {
        console.error('Add task error:', err);
      }
    }

    setItems((prev) => [
      {
        id: `local-${Date.now()}`,
        itemType: 'task',
        title,
        details: '',
        targetValue: 1,
        currentValue: 0,
        completed: false,
        dueLabel: newTaskDue.trim() || 'Today',
      },
      ...prev,
    ]);
    setNewTaskTitle('');
  };

  const handleToggleTask = async (task: ProductivityItem) => {
    const next = !task.completed;
    setItems((prev) => prev.map((i) => (i.id === task.id ? { ...i, completed: next } : i)));
    if (profile && !task.id.startsWith('local-')) {
      try {
        const token = await getToken();
        await apiFetch(
          `/api/productivity/${task.id}`,
          { method: 'PATCH', body: JSON.stringify({ completed: next }) },
          token
        );
      } catch (err) {
        console.error('Toggle task error:', err);
      }
    }
  };

  const handleDeleteItem = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (profile && !id.startsWith('local-')) {
      try {
        const token = await getToken();
        await apiFetch(`/api/productivity/${id}`, { method: 'DELETE' }, token);
      } catch (err) {
        console.error('Delete item error:', err);
      }
    }
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newGoalTitle.trim();
    if (!title) return;
    const safeTarget = Math.max(1, Number(newGoalTarget) || 1);

    if (profile) {
      try {
        const token = await getToken();
        const created = await apiFetch<ProductivityItem>(
          '/api/productivity',
          {
            method: 'POST',
            body: JSON.stringify({
              itemType: 'goal',
              title,
              targetValue: safeTarget,
              currentValue: 0,
              dueLabel: 'Active Goal',
            }),
          },
          token
        );
        setItems((prev) => [created, ...prev]);
        setNewGoalTitle('');
        return;
      } catch (err) {
        console.error('Add goal error:', err);
      }
    }

    setItems((prev) => [
      {
        id: `local-${Date.now()}`,
        itemType: 'goal',
        title,
        details: '',
        targetValue: safeTarget,
        currentValue: 0,
        completed: false,
        dueLabel: 'Active Goal',
      },
      ...prev,
    ]);
    setNewGoalTitle('');
  };

  const handleStepGoal = async (goal: ProductivityItem, delta: number) => {
    const nextVal = Math.max(0, Math.min(goal.targetValue, goal.currentValue + delta));
    const nextDone = nextVal >= goal.targetValue;
    setItems((prev) =>
      prev.map((i) =>
        i.id === goal.id ? { ...i, currentValue: nextVal, completed: nextDone } : i
      )
    );
    if (profile && !goal.id.startsWith('local-')) {
      try {
        const token = await getToken();
        await apiFetch(
          `/api/productivity/${goal.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ currentValue: nextVal, completed: nextDone }),
          },
          token
        );
      } catch (err) {
        console.error('Step goal error:', err);
      }
    }
  };

  const studyPlan = calculateStudyPlan(targetStudyMinutes, focusBlock, breakBlock);
  const textMetrics = analyzeTextMetrics(draftText);
  const freelanceRate = calculateFreelanceRate({
    annualIncomeGoal: annualGoal,
    billableHoursPerWeek: billableHours,
    workingWeeksPerYear: workingWeeks,
    taxAndOverheadPercent: overheadPct,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-violet-700 mb-2">Interactive Utilities</p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
            Productivity Zone
          </h1>
          <p className="text-base text-[#4B485E] max-w-2xl leading-relaxed">
            Task management, goal tracking, study session planning, live word &amp; reading-time
            analysis, and creator rate calculators—all usable immediately.
          </p>
        </div>
        {!profile && (
          <button
            type="button"
            onClick={openAuthModal}
            className="text-xs font-medium text-violet-700 hover:underline self-start md:self-end whitespace-nowrap"
          >
            Sign in to save tasks &amp; goals to your account
          </button>
        )}
      </div>

      {/* Tool Tabs */}
      <div className="flex items-center gap-1.5 flex-wrap mb-8">
        {(
          [
            { id: 'tasks', label: 'Tasks & Goal Tracker' },
            { id: 'planner', label: 'Study Planner' },
            { id: 'wordcounter', label: 'Word Counter' },
            { id: 'calculators', label: 'Freelance & Time Calculators' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#111019] text-white'
                : 'bg-white border border-[#E6E4EE] text-[#4B485E] hover:text-[#111019]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Tasks & Goals */}
      {activeTab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14">
          <section className="lg:col-span-6 bg-white border border-[#E6E4EE] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-semibold text-[#111019]">Task Queue</h2>
              <span className="text-xs font-mono text-[#6B6780] tabular-nums">
                {tasks.filter((t) => t.completed).length}/{tasks.length} complete
              </span>
            </div>

            <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2 mb-5">
              <label htmlFor="new-task-input" className="sr-only">
                Add a new task
              </label>
              <input
                id="new-task-input"
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add an actionable task..."
                className="flex-1 px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
              />
              <label htmlFor="new-task-due" className="sr-only">
                Due label
              </label>
              <input
                id="new-task-due"
                type="text"
                value={newTaskDue}
                onChange={(e) => setNewTaskDue(e.target.value)}
                placeholder="Today"
                className="w-full sm:w-28 px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-4 py-2 bg-violet-700 text-white text-xs font-medium hover:bg-violet-800 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </button>
            </form>

            <ul className="divide-y divide-[#EFEFF5]">
              {tasks.map((task) => (
                <li key={task.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task)}
                    aria-label={`Toggle completion for ${task.title}`}
                    className="flex items-center gap-3 text-left flex-1 min-w-0"
                  >
                    <span
                      className={`w-5 h-5 border flex items-center justify-center shrink-0 ${
                        task.completed
                          ? 'bg-violet-700 border-violet-700 text-white'
                          : 'border-[#C5BFD8] bg-white'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3" />}
                    </span>
                    <span
                      className={`text-sm truncate ${
                        task.completed ? 'line-through text-[#8A869E]' : 'text-[#111019]'
                      }`}
                    >
                      {task.title}
                    </span>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-[#6B6780]">{task.dueLabel}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(task.id)}
                      aria-label={`Delete task ${task.title}`}
                      className="text-[#8A869E] hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
              {tasks.length === 0 && (
                <li className="py-6 text-center text-xs text-[#6B6780]">
                  No tasks queued. Add your next priority above.
                </li>
              )}
            </ul>
          </section>

          <section className="lg:col-span-6 bg-white border border-[#E6E4EE] p-6">
            <h2 className="text-xl font-display font-semibold text-[#111019] mb-4">
              Goal Tracker
            </h2>

            <form onSubmit={handleAddGoal} className="flex flex-col sm:flex-row gap-2 mb-5">
              <label htmlFor="new-goal-input" className="sr-only">
                Goal title
              </label>
              <input
                id="new-goal-input"
                type="text"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="Define a measurable goal..."
                className="flex-1 px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
              />
              <label htmlFor="new-goal-target" className="sr-only">
                Target count
              </label>
              <input
                id="new-goal-target"
                type="number"
                min={1}
                max={1000}
                value={newGoalTarget}
                onChange={(e) => setNewGoalTarget(Number(e.target.value))}
                className="w-full sm:w-24 px-3 py-2 text-sm border border-[#D9D6E6] font-mono tabular-nums"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-4 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Goal</span>
              </button>
            </form>

            <div className="space-y-4">
              {goals.map((goal) => {
                const pct = calculateCompletionPercent(goal.currentValue, goal.targetValue);
                return (
                  <div key={goal.id} className="border border-[#EFEFF5] p-4 bg-[#FAFAFC]">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#111019]">{goal.title}</h3>
                        <p className="text-xs font-mono text-[#6B6780] tabular-nums mt-0.5">
                          {goal.currentValue} / {goal.targetValue} ({pct}%)
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStepGoal(goal, -1)}
                          aria-label={`Decrease progress for ${goal.title}`}
                          className="w-7 h-7 border border-[#D9D6E6] bg-white text-xs font-mono hover:border-[#111019]"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepGoal(goal, 1)}
                          aria-label={`Increase progress for ${goal.title}`}
                          className="w-7 h-7 border border-[#D9D6E6] bg-white text-xs font-mono hover:border-violet-600"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(goal.id)}
                          aria-label={`Delete goal ${goal.title}`}
                          className="w-7 h-7 text-[#8A869E] hover:text-red-700 inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#E6E4EE]">
                      <div
                        className="h-full bg-violet-700 transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Tab 2: Study Planner */}
      {activeTab === 'planner' && (
        <section className="bg-white border border-[#E6E4EE] p-6 sm:p-8 mb-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-[#111019]">
              Deep Study Session Planner
            </h2>
            <p className="text-sm text-[#4B485E]">
              Structure your target study minutes into realistic focus and recovery intervals.
            </p>
            <div>
              <label htmlFor="study-subject" className="block text-xs font-medium text-[#111019] mb-1">
                Focus Topic
              </label>
              <input
                id="study-subject"
                type="text"
                value={studySubject}
                onChange={(e) => setStudySubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6]"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="study-total" className="block text-xs font-medium text-[#111019] mb-1">
                  Target (min)
                </label>
                <input
                  id="study-total"
                  type="number"
                  min={15}
                  max={480}
                  value={targetStudyMinutes}
                  onChange={(e) => setTargetStudyMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="study-focus" className="block text-xs font-medium text-[#111019] mb-1">
                  Focus Block
                </label>
                <input
                  id="study-focus"
                  type="number"
                  min={15}
                  max={90}
                  value={focusBlock}
                  onChange={(e) => setFocusBlock(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="study-break" className="block text-xs font-medium text-[#111019] mb-1">
                  Break (min)
                </label>
                <input
                  id="study-break"
                  type="number"
                  min={0}
                  max={25}
                  value={breakBlock}
                  onChange={(e) => setBreakBlock(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#FAFAFC] border border-[#E6E4EE] p-6">
            <div className="text-xs font-mono text-violet-700 mb-1">Generated Schedule</div>
            <h3 className="text-lg font-display font-semibold text-[#111019] mb-4">
              {studySubject || 'Study Block'}
            </h3>
            <div className="grid grid-cols-3 gap-4 pb-5 mb-5 border-b border-[#E6E4EE]">
              <div>
                <div className="text-2xl font-mono font-semibold text-[#111019] tabular-nums">
                  {studyPlan.sessions}
                </div>
                <div className="text-xs text-[#6B6780]">Focus Blocks</div>
              </div>
              <div>
                <div className="text-2xl font-mono font-semibold text-[#111019] tabular-nums">
                  {studyPlan.totalFocusMinutes}m
                </div>
                <div className="text-xs text-[#6B6780]">Net Focus Time</div>
              </div>
              <div>
                <div className="text-2xl font-mono font-semibold text-violet-700 tabular-nums">
                  {studyPlan.totalElapsedMinutes}m
                </div>
                <div className="text-xs text-[#6B6780]">Total Elapsed</div>
              </div>
            </div>

            <ol className="space-y-2 text-xs text-[#353244] max-h-56 overflow-y-auto">
              {Array.from({ length: Math.min(studyPlan.sessions, 12) }).map((_, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between py-2 px-3 bg-white border border-[#EFEFF5]"
                >
                  <span className="font-medium text-[#111019]">
                    Block {idx + 1}: Focused Study ({focusBlock} min)
                  </span>
                  <span className="font-mono text-[#6B6780]">
                    {idx < studyPlan.sessions - 1 ? `+ ${breakBlock}m break` : 'Session wrap-up'}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Tab 3: Word Counter */}
      {activeTab === 'wordcounter' && (
        <section className="bg-white border border-[#E6E4EE] p-6 sm:p-8 mb-14">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-2xl font-display font-semibold text-[#111019]">
                Editorial Word &amp; Pacing Counter
              </h2>
              <p className="text-xs text-[#6B6780]">
                Real-time metrics for essays, scripts, captions, and documentation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraftText('')}
              className="px-3 py-1.5 text-xs border border-[#D9D6E6] text-[#4B485E] hover:text-[#111019]"
            >
              Clear Text
            </button>
          </div>

          <label htmlFor="word-counter-textarea" className="sr-only">
            Enter text to count words and reading time
          </label>
          <textarea
            id="word-counter-textarea"
            rows={7}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Type or paste your text here..."
            className="w-full p-4 text-sm leading-relaxed border border-[#D9D6E6] focus:border-violet-600 focus:outline-none mb-6"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Words', value: textMetrics.words },
              { label: 'Characters', value: textMetrics.characters },
              { label: 'No Spaces', value: textMetrics.charactersWithoutSpaces },
              { label: 'Sentences', value: textMetrics.sentences },
              { label: 'Read Time', value: `${textMetrics.readingTimeMinutes} min` },
              { label: 'Speak Time', value: `${textMetrics.speakingTimeMinutes} min` },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#FAFAFC] border border-[#EFEFF5] p-4">
                <div className="text-xl font-mono font-semibold text-[#111019] tabular-nums">
                  {stat.value}
                </div>
                <div className="text-xs text-[#6B6780] mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 4: Calculators */}
      {activeTab === 'calculators' && (
        <section className="bg-white border border-[#E6E4EE] p-6 sm:p-8 mb-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-[#111019]">
              Freelancer &amp; Creator Rate Calculator
            </h2>
            <p className="text-sm text-[#4B485E]">
              Estimate sustainable hourly and day rates accounting for non-billable time, holidays,
              and tax/tool overhead.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="calc-goal" className="block text-xs font-medium text-[#111019] mb-1">
                  Target Annual Take-Home ($)
                </label>
                <input
                  id="calc-goal"
                  type="number"
                  min={5000}
                  step={1000}
                  value={annualGoal}
                  onChange={(e) => setAnnualGoal(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="calc-hours" className="block text-xs font-medium text-[#111019] mb-1">
                  Billable Hours / Week
                </label>
                <input
                  id="calc-hours"
                  type="number"
                  min={5}
                  max={60}
                  value={billableHours}
                  onChange={(e) => setBillableHours(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="calc-weeks" className="block text-xs font-medium text-[#111019] mb-1">
                  Working Weeks / Year
                </label>
                <input
                  id="calc-weeks"
                  type="number"
                  min={20}
                  max={52}
                  value={workingWeeks}
                  onChange={(e) => setWorkingWeeks(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="calc-overhead" className="block text-xs font-medium text-[#111019] mb-1">
                  Tax &amp; Overhead Buffer (%)
                </label>
                <input
                  id="calc-overhead"
                  type="number"
                  min={0}
                  max={55}
                  value={overheadPct}
                  onChange={(e) => setOverheadPct(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#111019] text-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono text-violet-300 mb-2">Estimated Baseline</div>
              <div className="grid grid-cols-2 gap-6 py-4 border-y border-[#2A263D] mb-6">
                <div>
                  <div className="text-3xl font-mono font-bold tabular-nums">
                    ${freelanceRate.recommendedHourlyRate}
                  </div>
                  <div className="text-xs text-[#A6A2BA] mt-1">Suggested Hourly Rate</div>
                </div>
                <div>
                  <div className="text-3xl font-mono font-bold text-violet-300 tabular-nums">
                    ${freelanceRate.recommendedDayRate}
                  </div>
                  <div className="text-xs text-[#A6A2BA] mt-1">8-Hour Day Rate</div>
                </div>
              </div>
            </div>
            <div className="space-y-1.5 text-xs text-[#B6B2C9] font-mono tabular-nums">
              <div className="flex justify-between">
                <span>Gross Revenue Target:</span>
                <span>${freelanceRate.effectiveAnnualTarget.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Annual Billable Hours:</span>
                <span>{freelanceRate.billableHoursPerYear.toLocaleString()} hrs</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Curated Productivity Resources */}
      <section className="pt-8 border-t border-[#E6E4EE]">
        <p className="text-xs font-mono text-violet-700 mb-1">Curated Stack</p>
        <h2 className="text-2xl font-display font-semibold text-[#111019] mb-5">
          Dependable Productivity Resources
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PRODUCTIVITY_RESOURCES.map((res) => (
            <div key={res.name} className="bg-white border border-[#E6E4EE] p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-display font-semibold text-[#111019] mb-1.5">
                  {res.name}
                </h3>
                <p className="text-xs text-[#4B485E] leading-relaxed mb-4">{res.desc}</p>
              </div>
              <a
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900"
              >
                <span>Open Tool</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
