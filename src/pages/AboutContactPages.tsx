import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { RouteId } from '../types/zanfest';

export const AboutPage: React.FC<{ onNavigate: (route: RouteId) => void }> = ({ onNavigate }) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-10">
        <p className="text-xs font-mono text-violet-700 mb-2">Editorial Philosophy</p>
        <h1 className="text-3xl sm:text-5xl font-display font-bold text-[#111019] mb-4">
          About ZanFest
        </h1>
        <p className="text-lg text-[#4B485E] leading-relaxed max-w-2xl">
          Explore. Create. Elevate. ZanFest was built to replace scattered bookmark folders and
          noisy feeds with one calm, disciplined digital discovery platform.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        {[
          {
            num: '01',
            title: 'Verified Links & Honest Labels',
            text: 'Every tool in the AI Discovery Hub routes directly to its official destination with reviewed pricing dates. Gaming guidance labels estimated performance targets explicitly—never fabricated benchmarks.',
          },
          {
            num: '02',
            title: 'Actionable Craft Over Hype',
            text: 'From Skill Quest learning challenges to the Productivity Zone utilities and Creator Toolkit, ZanFest emphasizes things you can immediately apply in study, engineering, and creative work.',
          },
          {
            num: '03',
            title: 'Curated Community Standards',
            text: 'Creator Showcase submissions pass through editorial moderation before publication so readers encounter thoughtful, genuine work rather than automated spam.',
          },
        ].map((pillar) => (
          <div key={pillar.num} className="bg-white border border-[#E6E4EE] p-6">
            <div className="text-xs font-mono text-violet-700 mb-3">{pillar.num}</div>
            <h2 className="text-lg font-display font-semibold text-[#111019] mb-2">
              {pillar.title}
            </h2>
            <p className="text-sm text-[#4B485E] leading-relaxed">{pillar.text}</p>
          </div>
        ))}
      </div>

      <section className="bg-[#111019] text-white p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-display font-semibold mb-2">
            Have a remarkable tool, guide, or project to share?
          </h2>
          <p className="text-sm text-[#B6B2C9]">
            Submit your work to the Creator Showcase or write directly to the ZanFest editorial
            desk.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('showcase')}
            className="px-5 py-2.5 bg-violet-700 text-white text-xs font-medium hover:bg-violet-600"
          >
            Creator Showcase
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="px-5 py-2.5 border border-[#3E3957] text-white text-xs font-medium hover:border-white"
          >
            Contact Us
          </button>
        </div>
      </section>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError('Enter your name (at least 2 characters).');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Enter a clear subject.');
      return;
    }
    if (message.trim().length < 15) {
      setError('Message must be at least 15 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      setSuccess(res.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err?.message || 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-[#E6E4EE] pb-8 mb-10">
        <p className="text-xs font-mono text-violet-700 mb-2">Editorial Desk</p>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#111019] mb-3">
          Contact ZanFest
        </h1>
        <p className="text-base text-[#4B485E] max-w-2xl leading-relaxed">
          Recommend a verified tool, report an outdated pricing tier, ask about partnerships, or
          share feedback on our guides.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 bg-white border border-[#E6E4EE] p-6 sm:p-8">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}
          {success && (
            <div
              role="status"
              className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-medium text-[#111019] mb-1.5">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-medium text-[#111019] mb-1.5">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-xs font-medium text-[#111019] mb-1.5">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                placeholder="e.g., Tool suggestion for AI Discovery Hub"
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-[#111019] mb-1.5">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                placeholder="Share details, URLs, or context..."
                className="w-full px-3 py-2 text-sm border border-[#D9D6E6] focus:border-violet-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#111019] text-white text-sm font-medium hover:bg-violet-700 transition-colors disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E6E4EE] p-6">
            <h2 className="text-base font-display font-semibold text-[#111019] mb-2">
              Editorial Review Cadence
            </h2>
            <p className="text-sm text-[#4B485E] leading-relaxed">
              Every message is logged directly to the ZanFest editorial inbox and reviewed by our
              moderators. We verify all external URLs before publishing updates to the directory.
            </p>
          </div>
          <div className="bg-white border border-[#E6E4EE] p-6">
            <h2 className="text-base font-display font-semibold text-[#111019] mb-2">
              Submission Guidelines
            </h2>
            <p className="text-sm text-[#4B485E] leading-relaxed">
              Submitting a portfolio piece? Use the dedicated Creator Showcase submission form so
              your project enters the structured moderation queue with category metadata.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
