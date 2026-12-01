import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { AuthModal } from './components/AuthModal';
import { ArticleDetailModal } from './components/ArticleDetailModal';
import { HomePage } from './pages/HomePage';
import { RadarPage } from './pages/RadarPage';
import { AiHubPage } from './pages/AiHubPage';
import { GamingPage } from './pages/GamingPage';
import { TechArenaPage } from './pages/TechArenaPage';
import { CreatorToolkitPage } from './pages/CreatorToolkitPage';
import { SkillQuestPage } from './pages/SkillQuestPage';
import { ProductivityZonePage } from './pages/ProductivityZonePage';
import { CreatorShowcasePage } from './pages/CreatorShowcasePage';
import { WeeklyDropPage } from './pages/WeeklyDropPage';
import { AboutPage, ContactPage } from './pages/AboutContactPages';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { apiFetch } from './lib/api';
import { Article, BootstrapData, RouteId } from './types/zanfest';

const ROUTE_TITLES: Record<RouteId, string> = {
  home: 'ZanFest — Explore. Create. Elevate.',
  radar: 'ZanFest Radar — Curated Digital Discoveries',
  'ai-hub': 'AI Discovery Hub — Verified AI Tools | ZanFest',
  gaming: 'Gaming Universe — Reviews & PC Requirements | ZanFest',
  tech: 'Tech Arena — Hardware, Laptops & Diagnostics | ZanFest',
  'creator-toolkit': 'Creator Toolkit — Idea & Caption Generators | ZanFest',
  'skill-quest': 'Skill Quest — Interactive Digital Challenges | ZanFest',
  productivity: 'Productivity Zone — Planners, Tasks & Calculators | ZanFest',
  showcase: 'Creator Showcase — Community Portfolios | ZanFest',
  'weekly-drop': 'The Weekly Drop — Five Handpicked Discoveries | ZanFest',
  about: 'About ZanFest — Editorial Philosophy',
  contact: 'Contact ZanFest — Editorial Desk',
  dashboard: 'Member Dashboard — ZanFest',
  admin: 'Admin Console — ZanFest',
};

function parseRouteFromPath(pathname: string): RouteId {
  const clean = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!clean) return 'home';
  const valid: RouteId[] = [
    'home',
    'radar',
    'ai-hub',
    'gaming',
    'tech',
    'creator-toolkit',
    'skill-quest',
    'productivity',
    'showcase',
    'weekly-drop',
    'about',
    'contact',
    'dashboard',
    'admin',
  ];
  return valid.includes(clean as RouteId) ? (clean as RouteId) : 'home';
}

const ZanFestShell: React.FC = () => {
  const { profile, getToken, openAuthModal } = useAuth();
  const [route, setRoute] = useState<RouteId>(() => parseRouteFromPath(window.location.pathname));
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [bootLoading, setBootLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [bookmarkSet, setBookmarkSet] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const loadBootstrap = useCallback(async () => {
    setBootLoading(true);
    try {
      const token = await getToken();
      const data = await apiFetch<BootstrapData>('/api/bootstrap', {}, token);
      setBootstrap(data);
      const nextSet = new Set<string>();
      for (const bm of data.userBookmarks || []) {
        nextSet.add(`${bm.contentType}:${bm.contentId}`);
      }
      setBookmarkSet(nextSet);
    } catch (err) {
      console.error('Bootstrap load error:', err);
    } finally {
      setBootLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap, profile?.id]);

  useEffect(() => {
    document.title = ROUTE_TITLES[route] || ROUTE_TITLES.home;
  }, [route]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromPath(window.location.pathname));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navigate = useCallback((nextRoute: RouteId) => {
    setRoute(nextRoute);
    const targetPath = nextRoute === 'home' ? '/' : `/${nextRoute}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isBookmarked = useCallback(
    (contentType: string, contentId: string) => bookmarkSet.has(`${contentType}:${contentId}`),
    [bookmarkSet]
  );

  const handleToggleBookmark = useCallback(
    async (
      contentType: 'article' | 'ai_tool' | 'game' | 'challenge' | 'project',
      contentId: string
    ) => {
      if (!profile) {
        openAuthModal();
        showToast('Sign in to save bookmarks to your dashboard.');
        return;
      }
      const key = `${contentType}:${contentId}`;
      const wasSaved = bookmarkSet.has(key);
      setBookmarkSet((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(key);
        else next.add(key);
        return next;
      });
      try {
        const token = await getToken();
        const res = await apiFetch<{ bookmarked: boolean }>(
          '/api/bookmarks/toggle',
          {
            method: 'POST',
            body: JSON.stringify({ contentType, contentId }),
          },
          token
        );
        showToast(res.bookmarked ? 'Saved to your bookmarks.' : 'Removed from bookmarks.');
      } catch (err) {
        console.error('Bookmark toggle failed:', err);
        setBookmarkSet((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(key);
          else next.delete(key);
          return next;
        });
      }
    },
    [profile, openAuthModal, bookmarkSet, getToken, showToast]
  );

  const handleOpenArticleSlug = useCallback(async (slug: string) => {
    try {
      const article = await apiFetch<Article>(`/api/articles/${encodeURIComponent(slug)}`);
      setActiveArticle(article);
    } catch (err) {
      console.error('Open article slug failed:', err);
    }
  }, []);

  const categories = bootstrap?.categories || [];
  const catNameById = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC] text-[#111019]">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            data={bootstrap}
            loading={bootLoading}
            isBookmarked={isBookmarked}
            onToggleBookmark={handleToggleBookmark}
            onNavigate={navigate}
            onOpenArticle={setActiveArticle}
            onOpenSearch={() => setSearchOpen(true)}
          />
        )}
        {route === 'radar' && (
          <RadarPage
            categories={categories}
            isBookmarked={isBookmarked}
            onToggleBookmark={handleToggleBookmark}
            onOpenArticle={setActiveArticle}
          />
        )}
        {route === 'ai-hub' && (
          <AiHubPage
            categories={categories}
            isBookmarked={isBookmarked}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        {route === 'gaming' && (
          <GamingPage
            isBookmarked={isBookmarked}
            onToggleBookmark={handleToggleBookmark}
            onOpenArticle={setActiveArticle}
          />
        )}
        {route === 'tech' && (
          <TechArenaPage
            categories={categories}
            isBookmarked={isBookmarked}
            onToggleBookmark={handleToggleBookmark}
            onOpenArticle={setActiveArticle}
          />
        )}
        {route === 'creator-toolkit' && <CreatorToolkitPage onOpenArticle={setActiveArticle} />}
        {route === 'skill-quest' && (
          <SkillQuestPage
            categories={categories}
            isBookmarked={isBookmarked}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        {route === 'productivity' && <ProductivityZonePage />}
        {route === 'showcase' && <CreatorShowcasePage categories={categories} />}
        {route === 'weekly-drop' && <WeeklyDropPage />}
        {route === 'about' && <AboutPage onNavigate={navigate} />}
        {route === 'contact' && <ContactPage />}
        {route === 'dashboard' && (
          <UserDashboardPage
            onNavigate={navigate}
            onOpenArticleSlug={handleOpenArticleSlug}
            onBookmarkRemoved={(type, id) => {
              setBookmarkSet((prev) => {
                const next = new Set(prev);
                next.delete(`${type}:${id}`);
                return next;
              });
            }}
          />
        )}
        {route === 'admin' && (
          <AdminDashboardPage categories={categories} onDataChanged={loadBootstrap} />
        )}
      </main>

      <Footer onNavigate={navigate} onOpenSearch={() => setSearchOpen(true)} />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
        onOpenArticleSlug={handleOpenArticleSlug}
      />

      <AuthModal />

      <ArticleDetailModal
        article={activeArticle}
        categoryName={activeArticle?.categoryId ? catNameById.get(activeArticle.categoryId) : undefined}
        isBookmarked={activeArticle ? isBookmarked('article', activeArticle.id) : false}
        onToggleBookmark={(id) => handleToggleBookmark('article', id)}
        onClose={() => setActiveArticle(null)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#111019] text-white text-xs px-4 py-3 shadow-xl border border-[#2A263D]"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ZanFestShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
