import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { WeeklyDropItem } from '../types/zanfest';

const SLOT_ORDER = ['ai', 'gaming', 'technology', 'website', 'learning'];
const SLOT_TITLES: Record<string, string> = {
  ai: '01. AI Discovery',
  gaming: '02. Gaming Discovery',
  technology: '03. Technology Discovery',
  website: '04. Useful Website',
  learning: '05. Learning Resource',
};

export const WeeklyDropPage: React.FC = () => {
  const [drops, setDrops] = useState<WeeklyDropItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch<WeeklyDropItem[]>('/api/weekly-drop')
      .then(setDrops)
      .catch((err) => console.error('Weekly drop load error:', err))
      .finally(() => setLoading(false));
  }, []);

  const issues = Array.from(new Set(drops.map((d) => d.issueNumber))).sort((a, b) => b - a);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setMsg({ type: 'ok', text: res.message });
      setEmail('');
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'Unable to subscribe.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-mono text-violet-700 mb-2">Weekly Editorial Briefing</p>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
            The Weekly Drop
          </h1>
          <p className="text-base text-[#4B485E] max-w-2xl leading-relaxed">
            Every issue distills the week down to five high-signal picks: one AI discovery, one
            gaming pick, one technology explainer, one useful website, and one learning resource.
          </p>
        </div>

        <form onSubmit={handleSubscribe} className="w-full lg:w-96">
          <div className="flex gap-2">
            <label htmlFor="drop-newsletter-email" className="sr-only">
              Subscribe to The Weekly Drop
            </label>
            <input
              id="drop-newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Get each issue by email"
              className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700 whitespace-nowrap"
            >
              {submitting ? '...' : 'Subscribe'}
            </button>
          </div>
          {msg && (
            <p
              className={`mt-2 text-xs flex items-center gap-1 ${
                msg.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {msg.type === 'ok' && <Check className="w-3.5 h-3.5" />}
              <span>{msg.text}</span>
            </p>
          )}
        </form>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 bg-[#EFEFF5] animate-pulse" />
          ))}
        </div>
      ) : issues.length === 0 ? (
        <div className="bg-white border border-[#E6E4EE] p-12 text-center">
          <p className="text-base font-medium text-[#111019]">No published Weekly Drop issues yet.</p>
        </div>
      ) : (
        <div className="space-y-12">
          {issues.map((issueNum) => {
            const issueItems = drops.filter((d) => d.issueNumber === issueNum);
            const ordered = SLOT_ORDER.map((slot) =>
              issueItems.find((item) => item.slotType === slot)
            ).filter(Boolean) as WeeklyDropItem[];

            return (
              <section key={issueNum} className="bg-white border border-[#E6E4EE]">
                <div className="px-6 py-5 bg-[#111019] text-white flex items-center justify-between">
                  <h2 className="text-xl font-display font-semibold">
                    {issueItems[0]?.weekLabel || `Issue ${issueNum}`}
                  </h2>
                  <span className="text-xs font-mono text-violet-300 tabular-nums">
                    {ordered.length} Curated Picks
                  </span>
                </div>

                <div className="divide-y divide-[#EFEFF5]">
                  {ordered.map((item) => (
                    <article
                      key={item.id}
                      className="p-6 flex flex-col md:flex-row md:items-start justify-between gap-6"
                    >
                      <div className="flex-1 max-w-3xl">
                        <div className="text-xs font-mono text-violet-700 mb-1.5">
                          {SLOT_TITLES[item.slotType] || item.slotType}
                        </div>
                        <h3 className="text-xl font-display font-semibold text-[#111019] mb-2">
                          {item.title}
                        </h3>
                        <p className="text-sm text-[#4B485E] leading-relaxed mb-2">{item.summary}</p>
                        {item.highlightNote && (
                          <p className="text-xs text-[#6B6780] italic">
                            Why it made the drop: {item.highlightNote}
                          </p>
                        )}
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#D9D6E6] text-xs font-medium text-[#111019] hover:border-violet-600 hover:text-violet-700 self-start whitespace-nowrap shrink-0"
                      >
                        <span>Open Resource</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
