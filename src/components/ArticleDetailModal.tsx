import React, { useEffect } from 'react';
import { ArrowUpRight, Bookmark, X } from 'lucide-react';
import { Article } from '../types/zanfest';
import { SafeImage } from './SafeImage';

interface ArticleDetailModalProps {
  article: Article | null;
  categoryName?: string;
  isBookmarked: boolean;
  onToggleBookmark: (articleId: string) => void;
  onClose: () => void;
}

export const ArticleDetailModal: React.FC<ArticleDetailModalProps> = ({
  article,
  categoryName,
  isBookmarked,
  onToggleBookmark,
  onClose,
}) => {
  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [article, onClose]);

  if (!article) return null;

  const formattedDate = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Editorial Archive';

  const paragraphs = article.content.split(/\n+/).filter((p) => p.trim().length > 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111019]/65 backdrop-blur-xs overflow-y-auto p-4 sm:p-8 flex justify-center items-start"
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
    >
      <article className="w-full max-w-3xl bg-white border border-[#E6E4EE] shadow-2xl my-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E4EE]">
          <div className="text-xs text-[#6B6780] flex items-center gap-2 flex-wrap">
            <span className="capitalize font-medium text-violet-700">{article.section}</span>
            {categoryName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{categoryName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{article.readTimeMinutes} min read</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark(article.id)}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors ${
                isBookmarked
                  ? 'bg-violet-700 text-white border-violet-700'
                  : 'bg-white text-[#111019] border-[#D9D6E6] hover:border-[#111019]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close article"
              className="w-9 h-9 inline-flex items-center justify-center text-[#4B485E] hover:text-[#111019]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-10 py-8">
          <h1 className="text-2xl sm:text-4xl font-display font-semibold tracking-tight text-[#111019] leading-tight mb-4">
            {article.title}
          </h1>
          <div className="text-xs text-[#6B6780] mb-6">
            By {article.authorName} · {formattedDate}
          </div>

          {article.coverImage && (
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#F3F2F7] mb-8">
              <SafeImage src={article.coverImage} alt={article.title} label={categoryName} />
            </div>
          )}

          <p className="text-lg text-[#2C293B] leading-relaxed font-medium mb-6 max-w-prose">
            {article.excerpt}
          </p>

          <div className="space-y-4 text-[15px] text-[#353244] leading-[1.75] max-w-prose">
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          {article.externalUrl && (
            <div className="mt-8 pt-6 border-t border-[#E6E4EE] flex items-center justify-between gap-4 flex-wrap">
              <span className="text-xs text-[#6B6780]">Verified external reference</span>
              <a
                href={article.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111019] text-white text-xs font-medium hover:bg-violet-700 transition-colors"
              >
                <span>Visit Official Resource</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </article>
    </div>
  );
};
