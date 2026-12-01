import { Router, Request, Response, NextFunction } from 'express';
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  aiTools,
  articles,
  auditLogs,
  bookmarks,
  categories,
  contactMessages,
  creatorProjects,
  games,
  newsletterSubscribers,
  productivityItems,
  profiles,
  skillChallenges,
  userProgress,
  weeklyDrops,
} from '../db/schema.ts';
import { recordAuditLog } from '../db/users.ts';
import { AuthRequest, optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.ts';
import { generateCaptions, generateContentIdeas } from '../lib/gemini.ts';
import { isSafeExternalUrl, isSafeImageUrl, isValidEmail, slugify } from '../utils/validation.ts';

export const apiRouter = Router();

// Simple in-memory rate limiter for public write and AI endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please try again in a moment.' });
    }
    bucket.count += 1;
    next();
  };
}

const safeExternalUrlSchema = z
  .string()
  .trim()
  .min(8)
  .max(2048)
  .refine(isSafeExternalUrl, { message: 'Please provide a valid public http(s) URL.' });

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((val) => !val || isSafeExternalUrl(val), {
    message: 'URL must be a valid public http(s) address.',
  });

const optionalSafeImageSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((val) => isSafeImageUrl(val), {
    message: 'Image URL must be a valid https URL or local asset path.',
  });

// ============================================================================
// PUBLIC DISCOVERY ENDPOINTS
// ============================================================================

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'zanfest-api' });
});

apiRouter.get('/bootstrap', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const [
      allCategories,
      trendingArticles,
      featuredTools,
      featuredGames,
      techArticles,
      creatorArticles,
      challengesPreview,
      drops,
      approvedProjects,
      aiToolCountRows,
    ] = await Promise.all([
      db.select().from(categories).orderBy(categories.name),
      db
        .select()
        .from(articles)
        .where(and(eq(articles.status, 'published'), eq(articles.section, 'radar')))
        .orderBy(desc(articles.featured), desc(articles.publishedAt))
        .limit(6),
      db
        .select()
        .from(aiTools)
        .where(eq(aiTools.status, 'published'))
        .orderBy(desc(aiTools.featured), desc(aiTools.verifiedAt))
        .limit(6),
      db
        .select()
        .from(games)
        .where(eq(games.status, 'published'))
        .orderBy(desc(games.featured), desc(games.createdAt))
        .limit(4),
      db
        .select()
        .from(articles)
        .where(and(eq(articles.status, 'published'), eq(articles.section, 'tech')))
        .orderBy(desc(articles.featured), desc(articles.publishedAt))
        .limit(4),
      db
        .select()
        .from(articles)
        .where(and(eq(articles.status, 'published'), eq(articles.section, 'creator')))
        .orderBy(desc(articles.featured), desc(articles.publishedAt))
        .limit(4),
      db
        .select()
        .from(skillChallenges)
        .where(eq(skillChallenges.status, 'published'))
        .orderBy(desc(skillChallenges.createdAt))
        .limit(4),
      db
        .select()
        .from(weeklyDrops)
        .where(eq(weeklyDrops.status, 'published'))
        .orderBy(desc(weeklyDrops.issueNumber), weeklyDrops.slotType)
        .limit(10),
      db
        .select()
        .from(creatorProjects)
        .where(eq(creatorProjects.moderationStatus, 'approved'))
        .orderBy(desc(creatorProjects.createdAt))
        .limit(4),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(aiTools)
        .where(eq(aiTools.status, 'published')),
    ]);

    const latestIssue = drops.length > 0 ? drops[0].issueNumber : null;
    const latestWeeklyDrop = latestIssue
      ? drops.filter((d) => d.issueNumber === latestIssue)
      : [];

    let userBookmarkIds: Array<{ contentType: string; contentId: string }> = [];
    if (req.profile) {
      const bm = await db
        .select({
          contentType: bookmarks.contentType,
          contentId: bookmarks.contentId,
        })
        .from(bookmarks)
        .where(eq(bookmarks.userId, req.profile.id));
      userBookmarkIds = bm;
    }

    res.json({
      categories: allCategories,
      trendingArticles,
      featuredTools,
      totalAiTools: aiToolCountRows[0]?.count ?? featuredTools.length,
      featuredGames,
      techArticles,
      creatorArticles,
      challengesPreview,
      latestWeeklyDrop,
      approvedProjects,
      userBookmarks: userBookmarkIds,
    });
  } catch (error) {
    console.error('Bootstrap query error:', error);
    res.status(500).json({ error: 'Unable to load discovery feed right now.' });
  }
});

apiRouter.get('/categories', async (req, res) => {
  try {
    const section = typeof req.query.section === 'string' ? req.query.section : undefined;
    const rows = section
      ? await db.select().from(categories).where(eq(categories.section, section)).orderBy(categories.name)
      : await db.select().from(categories).orderBy(categories.section, categories.name);
    res.json(rows);
  } catch (error) {
    console.error('Categories error:', error);
    res.status(500).json({ error: 'Failed to load categories.' });
  }
});

apiRouter.get('/articles', async (req, res) => {
  try {
    const section = typeof req.query.section === 'string' ? req.query.section : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(articles.status, 'published')];
    if (section && section !== 'all') {
      conditions.push(eq(articles.section, section));
    }
    if (categoryId && categoryId !== 'all') {
      conditions.push(eq(articles.categoryId, categoryId));
    }
    if (q) {
      conditions.push(
        or(ilike(articles.title, `%${q}%`), ilike(articles.excerpt, `%${q}%`), ilike(articles.content, `%${q}%`))!
      );
    }

    const rows = await db
      .select()
      .from(articles)
      .where(and(...conditions))
      .orderBy(desc(articles.featured), desc(articles.publishedAt));
    res.json(rows);
  } catch (error) {
    console.error('Articles error:', error);
    res.status(500).json({ error: 'Failed to load articles.' });
  }
});

apiRouter.get('/articles/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '');
    const rows = await db
      .select()
      .from(articles)
      .where(and(eq(articles.slug, slug), eq(articles.status, 'published')))
      .limit(1);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Article not found.' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Article detail error:', error);
    res.status(500).json({ error: 'Failed to load article.' });
  }
});

apiRouter.get('/ai-tools', async (req, res) => {
  try {
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
    const pricing = typeof req.query.pricing === 'string' ? req.query.pricing : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(aiTools.status, 'published')];
    if (categoryId && categoryId !== 'all') {
      conditions.push(eq(aiTools.categoryId, categoryId));
    }
    if (pricing && pricing !== 'all') {
      conditions.push(eq(aiTools.pricingType, pricing));
    }
    if (q) {
      conditions.push(or(ilike(aiTools.name, `%${q}%`), ilike(aiTools.description, `%${q}%`))!);
    }

    const rows = await db
      .select()
      .from(aiTools)
      .where(and(...conditions))
      .orderBy(desc(aiTools.featured), aiTools.name);
    res.json(rows);
  } catch (error) {
    console.error('AI tools error:', error);
    res.status(500).json({ error: 'Failed to load AI tools directory.' });
  }
});

apiRouter.get('/games', async (req, res) => {
  try {
    const genre = typeof req.query.genre === 'string' ? req.query.genre : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(games.status, 'published')];
    if (genre && genre !== 'all') {
      conditions.push(eq(games.genre, genre));
    }
    if (q) {
      conditions.push(
        or(ilike(games.name, `%${q}%`), ilike(games.description, `%${q}%`), ilike(games.genre, `%${q}%`))!
      );
    }

    const rows = await db
      .select()
      .from(games)
      .where(and(...conditions))
      .orderBy(desc(games.featured), games.name);
    res.json(rows);
  } catch (error) {
    console.error('Games error:', error);
    res.status(500).json({ error: 'Failed to load games.' });
  }
});

apiRouter.get('/challenges', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(skillChallenges.status, 'published')];
    if (categoryId && categoryId !== 'all') {
      conditions.push(eq(skillChallenges.categoryId, categoryId));
    }
    if (difficulty && difficulty !== 'all') {
      conditions.push(eq(skillChallenges.difficulty, difficulty));
    }
    if (q) {
      conditions.push(
        or(ilike(skillChallenges.title, `%${q}%`), ilike(skillChallenges.description, `%${q}%`))!
      );
    }

    const rows = await db
      .select()
      .from(skillChallenges)
      .where(and(...conditions))
      .orderBy(skillChallenges.difficulty, skillChallenges.title);

    const progressMap = new Map<string, string>();
    if (req.profile) {
      const progressRows = await db
        .select()
        .from(userProgress)
        .where(eq(userProgress.userId, req.profile.id));
      for (const row of progressRows) {
        progressMap.set(row.challengeId, row.completionStatus);
      }
    }

    res.json(
      rows.map((row) => ({
        ...row,
        userStatus: progressMap.get(row.id) || 'not_started',
      }))
    );
  } catch (error) {
    console.error('Challenges error:', error);
    res.status(500).json({ error: 'Failed to load Skill Quest challenges.' });
  }
});

apiRouter.get('/projects', async (req, res) => {
  try {
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(creatorProjects.moderationStatus, 'approved')];
    if (categoryId && categoryId !== 'all') {
      conditions.push(eq(creatorProjects.categoryId, categoryId));
    }
    if (q) {
      conditions.push(
        or(
          ilike(creatorProjects.title, `%${q}%`),
          ilike(creatorProjects.description, `%${q}%`),
          ilike(creatorProjects.creatorName, `%${q}%`)
        )!
      );
    }

    const rows = await db
      .select()
      .from(creatorProjects)
      .where(and(...conditions))
      .orderBy(desc(creatorProjects.createdAt));
    res.json(rows);
  } catch (error) {
    console.error('Projects error:', error);
    res.status(500).json({ error: 'Failed to load Creator Showcase.' });
  }
});

const submitProjectSchema = z.object({
  creatorName: z.string().trim().min(2, 'Creator name must be at least 2 characters.').max(80),
  title: z.string().trim().min(3, 'Project title must be at least 3 characters.').max(120),
  description: z.string().trim().min(15, 'Please provide at least 15 characters describing the project.').max(1000),
  categoryId: z.string().uuid().optional().nullable(),
  previewImage: optionalSafeImageSchema,
  projectUrl: safeExternalUrlSchema,
});

apiRouter.post('/projects', rateLimit(10, 60_000), optionalAuth, async (req: AuthRequest, res) => {
  const parsed = submitProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project submission.' });
  }
  try {
    const [created] = await db
      .insert(creatorProjects)
      .values({
        userId: req.profile?.id || null,
        creatorName: parsed.data.creatorName,
        title: parsed.data.title,
        description: parsed.data.description,
        categoryId: parsed.data.categoryId || null,
        previewImage: parsed.data.previewImage || null,
        projectUrl: parsed.data.projectUrl,
        moderationStatus: 'pending',
      })
      .returning();

    res.status(201).json({
      id: created.id,
      moderationStatus: created.moderationStatus,
      message: 'Submission received and queued for editorial moderation.',
    });
  } catch (error) {
    console.error('Project submission error:', error);
    res.status(500).json({ error: 'Unable to submit project right now.' });
  }
});

apiRouter.get('/weekly-drop', async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(weeklyDrops)
      .where(eq(weeklyDrops.status, 'published'))
      .orderBy(desc(weeklyDrops.issueNumber), weeklyDrops.slotType);
    res.json(rows);
  } catch (error) {
    console.error('Weekly drop error:', error);
    res.status(500).json({ error: 'Failed to load The Weekly Drop.' });
  }
});

apiRouter.get('/search', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const type = typeof req.query.type === 'string' ? req.query.type : 'all';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'relevance';

    if (!q || q.length < 2) {
      return res.json({ query: q, total: 0, results: [] });
    }

    const pattern = `%${q}%`;
    const results: Array<{
      id: string;
      type: 'article' | 'ai_tool' | 'game' | 'challenge' | 'project';
      section: string;
      title: string;
      subtitle: string;
      slug?: string;
      url?: string | null;
      date: string;
    }> = [];

    const tasks: Array<Promise<void>> = [];

    if (type === 'all' || type === 'article' || type === 'radar' || type === 'tech' || type === 'creator') {
      tasks.push(
        db
          .select()
          .from(articles)
          .where(
            and(
              eq(articles.status, 'published'),
              type === 'radar' || type === 'tech' || type === 'creator'
                ? eq(articles.section, type)
                : sql`true`,
              or(ilike(articles.title, pattern), ilike(articles.excerpt, pattern), ilike(articles.content, pattern))
            )
          )
          .limit(15)
          .then((rows) => {
            for (const row of rows) {
              results.push({
                id: row.id,
                type: 'article',
                section: row.section,
                title: row.title,
                subtitle: row.excerpt,
                slug: row.slug,
                url: row.externalUrl,
                date: (row.publishedAt || row.createdAt).toISOString(),
              });
            }
          })
      );
    }

    if (type === 'all' || type === 'ai_tool') {
      tasks.push(
        db
          .select()
          .from(aiTools)
          .where(
            and(
              eq(aiTools.status, 'published'),
              or(ilike(aiTools.name, pattern), ilike(aiTools.description, pattern))
            )
          )
          .limit(15)
          .then((rows) => {
            for (const row of rows) {
              results.push({
                id: row.id,
                type: 'ai_tool',
                section: 'ai-hub',
                title: row.name,
                subtitle: `${row.pricingType} — ${row.description}`,
                slug: row.slug,
                url: row.officialUrl,
                date: row.verifiedAt.toISOString(),
              });
            }
          })
      );
    }

    if (type === 'all' || type === 'game') {
      tasks.push(
        db
          .select()
          .from(games)
          .where(
            and(
              eq(games.status, 'published'),
              or(ilike(games.name, pattern), ilike(games.description, pattern), ilike(games.genre, pattern))
            )
          )
          .limit(15)
          .then((rows) => {
            for (const row of rows) {
              results.push({
                id: row.id,
                type: 'game',
                section: 'gaming',
                title: row.name,
                subtitle: `${row.genre} · ${row.platform} — ${row.description}`,
                slug: row.slug,
                url: row.officialUrl,
                date: row.createdAt.toISOString(),
              });
            }
          })
      );
    }

    if (type === 'all' || type === 'challenge') {
      tasks.push(
        db
          .select()
          .from(skillChallenges)
          .where(
            and(
              eq(skillChallenges.status, 'published'),
              or(ilike(skillChallenges.title, pattern), ilike(skillChallenges.description, pattern))
            )
          )
          .limit(15)
          .then((rows) => {
            for (const row of rows) {
              results.push({
                id: row.id,
                type: 'challenge',
                section: 'skill-quest',
                title: row.title,
                subtitle: `${row.difficulty} · ${row.estimatedMinutes} min — ${row.description}`,
                slug: row.slug,
                date: row.createdAt.toISOString(),
              });
            }
          })
      );
    }

    if (type === 'all' || type === 'project') {
      tasks.push(
        db
          .select()
          .from(creatorProjects)
          .where(
            and(
              eq(creatorProjects.moderationStatus, 'approved'),
              or(
                ilike(creatorProjects.title, pattern),
                ilike(creatorProjects.description, pattern),
                ilike(creatorProjects.creatorName, pattern)
              )
            )
          )
          .limit(10)
          .then((rows) => {
            for (const row of rows) {
              results.push({
                id: row.id,
                type: 'project',
                section: 'showcase',
                title: row.title,
                subtitle: `By ${row.creatorName} — ${row.description}`,
                url: row.projectUrl,
                date: row.createdAt.toISOString(),
              });
            }
          })
      );
    }

    await Promise.all(tasks);

    if (sort === 'newest') {
      results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else if (sort === 'title') {
      results.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      const lower = q.toLowerCase();
      results.sort((a, b) => {
        const aStarts = a.title.toLowerCase().includes(lower) ? 1 : 0;
        const bStarts = b.title.toLowerCase().includes(lower) ? 1 : 0;
        return bStarts - aStarts;
      });
    }

    res.json({ query: q, total: results.length, results });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search could not be completed right now.' });
  }
});

// Newsletter & Contact
apiRouter.post('/newsletter', rateLimit(10, 60_000), async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  try {
    const existing = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, email))
      .limit(1);

    if (existing.length > 0) {
      if (existing[0].subscriptionStatus !== 'active') {
        await db
          .update(newsletterSubscribers)
          .set({ subscriptionStatus: 'active' })
          .where(eq(newsletterSubscribers.id, existing[0].id));
        return res.status(200).json({ message: 'Welcome back. Your Weekly Drop subscription is active again.' });
      }
      return res.status(200).json({ message: 'This email is already subscribed to The Weekly Drop.' });
    }

    await db.insert(newsletterSubscribers).values({
      email,
      subscriptionStatus: 'active',
    });

    res.status(201).json({ message: 'Subscribed. Expect the next Weekly Drop in your inbox.' });
  } catch (error) {
    console.error('Newsletter error:', error);
    res.status(500).json({ error: 'Unable to subscribe right now. Please try again.' });
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please provide your name.').max(80),
  email: z.string().trim().email('Please provide a valid email address.'),
  subject: z.string().trim().min(3, 'Please provide a clear subject.').max(140),
  message: z.string().trim().min(15, 'Message must be at least 15 characters.').max(2000),
});

apiRouter.post('/contact', rateLimit(8, 60_000), async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid contact form data.' });
  }
  try {
    await db.insert(contactMessages).values({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: 'new',
    });
    res.status(201).json({ message: 'Message received. The ZanFest editorial team will reply shortly.' });
  } catch (error) {
    console.error('Contact error:', error);
    res.status(500).json({ error: 'Unable to send message right now.' });
  }
});

// ============================================================================
// CREATOR TOOLKIT SERVER-SIDE AI ENDPOINTS
// ============================================================================

const ideaSchema = z.object({
  niche: z.string().trim().min(2, 'Specify your niche or topic.').max(100),
  audience: z.string().trim().min(2, 'Specify your audience.').max(100),
  platform: z.string().trim().min(2).max(50),
  goal: z.string().trim().min(2).max(100),
});

apiRouter.post('/creator-toolkit/ideas', rateLimit(12, 60_000), async (req, res) => {
  const parsed = ideaSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input.' });
  }
  try {
    const ideas = await generateContentIdeas(parsed.data);
    res.json({ ideas });
  } catch (error: any) {
    console.error('Idea generation error:', error);
    res.status(503).json({
      error: error?.message || 'AI idea generator is temporarily unavailable.',
    });
  }
});

const captionSchema = z.object({
  topic: z.string().trim().min(3, 'Describe what your post is about.').max(280),
  platform: z.string().trim().min(2).max(50),
  tone: z.string().trim().min(2).max(50),
  callToAction: z.string().trim().min(2).max(120),
});

apiRouter.post('/creator-toolkit/captions', rateLimit(12, 60_000), async (req, res) => {
  const parsed = captionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input.' });
  }
  try {
    const captions = await generateCaptions(parsed.data);
    res.json({ captions });
  } catch (error: any) {
    console.error('Caption generation error:', error);
    res.status(503).json({
      error: error?.message || 'AI caption generator is temporarily unavailable.',
    });
  }
});

// ============================================================================
// AUTHENTICATED USER ENDPOINTS
// ============================================================================

apiRouter.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = req.profile!;
    const [userBookmarks, userProgressRows, userSubmissions] = await Promise.all([
      db.select().from(bookmarks).where(eq(bookmarks.userId, profile.id)).orderBy(desc(bookmarks.createdAt)),
      db.select().from(userProgress).where(eq(userProgress.userId, profile.id)),
      db
        .select()
        .from(creatorProjects)
        .where(eq(creatorProjects.userId, profile.id))
        .orderBy(desc(creatorProjects.createdAt)),
    ]);

    res.json({
      profile,
      stats: {
        bookmarksCount: userBookmarks.length,
        completedChallenges: userProgressRows.filter((p) => p.completionStatus === 'completed').length,
        inProgressChallenges: userProgressRows.filter((p) => p.completionStatus === 'in_progress').length,
        submissionsCount: userSubmissions.length,
      },
      submissions: userSubmissions,
    });
  } catch (error) {
    console.error('GET /me error:', error);
    res.status(500).json({ error: 'Unable to load account dashboard.' });
  }
});

const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters.').max(60),
  bio: z.string().trim().max(300).optional().nullable(),
});

apiRouter.patch('/me', requireAuth, async (req: AuthRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update.' });
  }
  try {
    const [updated] = await db
      .update(profiles)
      .set({
        displayName: parsed.data.displayName,
        bio: parsed.data.bio ?? null,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, req.profile!.id))
      .returning();
    res.json({ profile: updated });
  } catch (error) {
    console.error('PATCH /me error:', error);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

apiRouter.get('/bookmarks', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(bookmarks)
      .where(eq(bookmarks.userId, req.profile!.id))
      .orderBy(desc(bookmarks.createdAt));

    const articleIds = rows.filter((r) => r.contentType === 'article').map((r) => r.contentId);
    const toolIds = rows.filter((r) => r.contentType === 'ai_tool').map((r) => r.contentId);
    const gameIds = rows.filter((r) => r.contentType === 'game').map((r) => r.contentId);
    const challengeIds = rows.filter((r) => r.contentType === 'challenge').map((r) => r.contentId);

    const [articleList, toolList, gameList, challengeList] = await Promise.all([
      articleIds.length ? db.select().from(articles).where(inArray(articles.id, articleIds)) : Promise.resolve([]),
      toolIds.length ? db.select().from(aiTools).where(inArray(aiTools.id, toolIds)) : Promise.resolve([]),
      gameIds.length ? db.select().from(games).where(inArray(games.id, gameIds)) : Promise.resolve([]),
      challengeIds.length
        ? db.select().from(skillChallenges).where(inArray(skillChallenges.id, challengeIds))
        : Promise.resolve([]),
    ]);

    const itemMap = new Map<string, { title: string; subtitle: string; section: string; slug?: string; url?: string }>();
    articleList.forEach((a) =>
      itemMap.set(`article:${a.id}`, { title: a.title, subtitle: a.excerpt, section: a.section, slug: a.slug })
    );
    toolList.forEach((t) =>
      itemMap.set(`ai_tool:${t.id}`, { title: t.name, subtitle: t.description, section: 'ai-hub', url: t.officialUrl })
    );
    gameList.forEach((g) =>
      itemMap.set(`game:${g.id}`, { title: g.name, subtitle: g.description, section: 'gaming', url: g.officialUrl })
    );
    challengeList.forEach((c) =>
      itemMap.set(`challenge:${c.id}`, { title: c.title, subtitle: c.description, section: 'skill-quest' })
    );

    res.json(
      rows.map((r) => ({
        ...r,
        item: itemMap.get(`${r.contentType}:${r.contentId}`) || null,
      }))
    );
  } catch (error) {
    console.error('GET /bookmarks error:', error);
    res.status(500).json({ error: 'Unable to load bookmarks.' });
  }
});

const toggleBookmarkSchema = z.object({
  contentType: z.enum(['article', 'ai_tool', 'game', 'challenge', 'project']),
  contentId: z.string().uuid(),
});

apiRouter.post('/bookmarks/toggle', requireAuth, async (req: AuthRequest, res) => {
  const parsed = toggleBookmarkSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid bookmark target.' });
  }
  try {
    const existing = await db
      .select()
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, req.profile!.id),
          eq(bookmarks.contentType, parsed.data.contentType),
          eq(bookmarks.contentId, parsed.data.contentId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db.delete(bookmarks).where(eq(bookmarks.id, existing[0].id));
      return res.json({ bookmarked: false });
    }

    await db.insert(bookmarks).values({
      userId: req.profile!.id,
      contentType: parsed.data.contentType,
      contentId: parsed.data.contentId,
    });
    res.status(201).json({ bookmarked: true });
  } catch (error) {
    console.error('Bookmark toggle error:', error);
    res.status(500).json({ error: 'Unable to update bookmark.' });
  }
});

const progressUpdateSchema = z.object({
  completionStatus: z.enum(['not_started', 'in_progress', 'completed']),
});

apiRouter.put('/progress/:challengeId', requireAuth, async (req: AuthRequest, res) => {
  const challengeId = String(req.params.challengeId || '');
  if (!z.string().uuid().safeParse(challengeId).success) {
    return res.status(400).json({ error: 'Invalid challenge ID.' });
  }
  const parsed = progressUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid completion status.' });
  }
  try {
    const completedAt = parsed.data.completionStatus === 'completed' ? new Date() : null;
    const [row] = await db
      .insert(userProgress)
      .values({
        userId: req.profile!.id,
        challengeId,
        completionStatus: parsed.data.completionStatus,
        completedAt,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [userProgress.userId, userProgress.challengeId],
        set: {
          completionStatus: parsed.data.completionStatus,
          completedAt,
          updatedAt: new Date(),
        },
      })
      .returning();

    res.json(row);
  } catch (error) {
    console.error('Progress update error:', error);
    res.status(500).json({ error: 'Unable to save challenge progress.' });
  }
});

// User Productivity Sync
apiRouter.get('/productivity', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(productivityItems)
      .where(eq(productivityItems.userId, req.profile!.id))
      .orderBy(desc(productivityItems.createdAt));
    res.json(rows);
  } catch (error) {
    console.error('GET /productivity error:', error);
    res.status(500).json({ error: 'Unable to load productivity workspace.' });
  }
});

const createProductivitySchema = z.object({
  itemType: z.enum(['task', 'goal', 'study_block']),
  title: z.string().trim().min(1).max(160),
  details: z.string().trim().max(400).optional(),
  targetValue: z.number().int().min(1).max(10000).optional(),
  currentValue: z.number().int().min(0).max(10000).optional(),
  dueLabel: z.string().trim().max(60).optional().nullable(),
});

apiRouter.post('/productivity', requireAuth, async (req: AuthRequest, res) => {
  const parsed = createProductivitySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid productivity item.' });
  }
  try {
    const [created] = await db
      .insert(productivityItems)
      .values({
        userId: req.profile!.id,
        itemType: parsed.data.itemType,
        title: parsed.data.title,
        details: parsed.data.details || '',
        targetValue: parsed.data.targetValue ?? 100,
        currentValue: parsed.data.currentValue ?? 0,
        dueLabel: parsed.data.dueLabel ?? null,
      })
      .returning();
    res.status(201).json(created);
  } catch (error) {
    console.error('POST /productivity error:', error);
    res.status(500).json({ error: 'Unable to save item.' });
  }
});

apiRouter.patch('/productivity/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid item ID.' });
  }
  const updateSchema = z.object({
    completed: z.boolean().optional(),
    currentValue: z.number().int().min(0).max(10000).optional(),
    title: z.string().trim().min(1).max(160).optional(),
  });
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid update fields.' });
  }
  try {
    const [updated] = await db
      .update(productivityItems)
      .set(parsed.data)
      .where(and(eq(productivityItems.id, id), eq(productivityItems.userId, req.profile!.id)))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Item not found.' });
    res.json(updated);
  } catch (error) {
    console.error('PATCH /productivity error:', error);
    res.status(500).json({ error: 'Unable to update item.' });
  }
});

apiRouter.delete('/productivity/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid item ID.' });
  }
  try {
    await db
      .delete(productivityItems)
      .where(and(eq(productivityItems.id, id), eq(productivityItems.userId, req.profile!.id)));
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /productivity error:', error);
    res.status(500).json({ error: 'Unable to delete item.' });
  }
});

// ============================================================================
// PROTECTED ADMIN ENDPOINTS (Server-Side Verified RBAC)
// ============================================================================

apiRouter.get('/admin/overview', requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const [
      articlesRows,
      toolsRows,
      gamesRows,
      challengesRows,
      projectsRows,
      dropsRows,
      subsRows,
      usersRows,
      messagesRows,
      logsRows,
    ] = await Promise.all([
      db.select().from(articles).orderBy(desc(articles.updatedAt)),
      db.select().from(aiTools).orderBy(desc(aiTools.createdAt)),
      db.select().from(games).orderBy(desc(games.createdAt)),
      db.select().from(skillChallenges).orderBy(desc(skillChallenges.createdAt)),
      db.select().from(creatorProjects).orderBy(desc(creatorProjects.createdAt)),
      db.select().from(weeklyDrops).orderBy(desc(weeklyDrops.issueNumber), weeklyDrops.slotType),
      db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt)),
      db.select().from(profiles).orderBy(desc(profiles.createdAt)),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(30),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(40),
    ]);

    res.json({
      counts: {
        articles: articlesRows.length,
        publishedArticles: articlesRows.filter((a) => a.status === 'published').length,
        aiTools: toolsRows.length,
        games: gamesRows.length,
        challenges: challengesRows.length,
        pendingProjects: projectsRows.filter((p) => p.moderationStatus === 'pending').length,
        approvedProjects: projectsRows.filter((p) => p.moderationStatus === 'approved').length,
        weeklyDrops: dropsRows.length,
        subscribers: subsRows.filter((s) => s.subscriptionStatus === 'active').length,
        users: usersRows.length,
        unreadMessages: messagesRows.filter((m) => m.status === 'new').length,
      },
      articles: articlesRows,
      aiTools: toolsRows,
      games: gamesRows,
      challenges: challengesRows,
      projects: projectsRows,
      weeklyDrops: dropsRows,
      subscribers: subsRows,
      users: usersRows,
      messages: messagesRows,
      auditLogs: logsRows,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Unable to load admin dashboard.' });
  }
});

// Admin Articles CRUD
const adminArticleSchema = z.object({
  title: z.string().trim().min(3).max(180),
  section: z.enum(['radar', 'gaming', 'tech', 'creator']),
  excerpt: z.string().trim().min(10).max(500),
  content: z.string().trim().min(20).max(20000),
  coverImage: optionalSafeImageSchema,
  categoryId: z.string().uuid().optional().nullable(),
  readTimeMinutes: z.number().int().min(1).max(60).optional(),
  featured: z.boolean().optional(),
  externalUrl: optionalSafeUrlSchema,
  status: z.enum(['published', 'draft']).optional(),
});

apiRouter.post('/admin/articles', requireAdmin, async (req: AuthRequest, res) => {
  const parsed = adminArticleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article payload.' });
  }
  try {
    const baseSlug = slugify(parsed.data.title) || 'article';
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const [created] = await db
      .insert(articles)
      .values({
        title: parsed.data.title,
        slug,
        section: parsed.data.section,
        excerpt: parsed.data.excerpt,
        content: parsed.data.content,
        coverImage: parsed.data.coverImage || null,
        categoryId: parsed.data.categoryId || null,
        authorId: req.profile!.id,
        authorName: req.profile!.displayName,
        readTimeMinutes: parsed.data.readTimeMinutes ?? 4,
        featured: parsed.data.featured ?? false,
        externalUrl: parsed.data.externalUrl || null,
        status: parsed.data.status ?? 'published',
        publishedAt: parsed.data.status === 'draft' ? null : new Date(),
      })
      .returning();

    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'create',
      entityType: 'article',
      entityId: created.id,
      summary: `Created ${created.section} article "${created.title}" (${created.status})`,
    });
    res.status(201).json(created);
  } catch (error) {
    console.error('Admin create article error:', error);
    res.status(500).json({ error: 'Unable to create article.' });
  }
});

apiRouter.patch('/admin/articles/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid article ID.' });
  }
  const parsed = adminArticleSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
  }
  try {
    const [updated] = await db
      .update(articles)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
        ...(parsed.data.status === 'published' ? { publishedAt: new Date() } : {}),
      })
      .where(eq(articles.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Article not found.' });

    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'update',
      entityType: 'article',
      entityId: updated.id,
      summary: `Updated article "${updated.title}" (${updated.status})`,
    });
    res.json(updated);
  } catch (error) {
    console.error('Admin update article error:', error);
    res.status(500).json({ error: 'Unable to update article.' });
  }
});

apiRouter.delete('/admin/articles/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid article ID.' });
  }
  try {
    const [deleted] = await db.delete(articles).where(eq(articles.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Article not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'delete',
      entityType: 'article',
      entityId: id,
      summary: `Deleted article "${deleted.title}"`,
    });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete article error:', error);
    res.status(500).json({ error: 'Unable to delete article.' });
  }
});

// Admin AI Tools CRUD
const adminAiToolSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(800),
  categoryId: z.string().uuid().optional().nullable(),
  officialUrl: safeExternalUrlSchema,
  logoUrl: optionalSafeImageSchema,
  pricingType: z.enum(['Free', 'Freemium', 'Paid', 'Open Source', 'Pricing on site']),
  features: z.array(z.string().trim().min(1).max(80)).max(8).optional(),
  featured: z.boolean().optional(),
  status: z.enum(['published', 'draft']).optional(),
});

apiRouter.post('/admin/ai-tools', requireAdmin, async (req: AuthRequest, res) => {
  const parsed = adminAiToolSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid AI tool payload.' });
  }
  try {
    const slug = `${slugify(parsed.data.name) || 'tool'}-${Date.now().toString(36).slice(-4)}`;
    const [created] = await db
      .insert(aiTools)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        categoryId: parsed.data.categoryId || null,
        officialUrl: parsed.data.officialUrl,
        logoUrl: parsed.data.logoUrl || null,
        pricingType: parsed.data.pricingType,
        features: parsed.data.features || [],
        featured: parsed.data.featured ?? false,
        status: parsed.data.status ?? 'published',
        verifiedAt: new Date(),
      })
      .returning();

    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'create',
      entityType: 'ai_tool',
      entityId: created.id,
      summary: `Added AI tool "${created.name}"`,
    });
    res.status(201).json(created);
  } catch (error) {
    console.error('Admin create AI tool error:', error);
    res.status(500).json({ error: 'Unable to create AI tool.' });
  }
});

apiRouter.patch('/admin/ai-tools/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid AI tool ID.' });
  }
  const parsed = adminAiToolSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
  }
  try {
    const [updated] = await db
      .update(aiTools)
      .set({ ...parsed.data, verifiedAt: new Date() })
      .where(eq(aiTools.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'AI tool not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'update',
      entityType: 'ai_tool',
      entityId: updated.id,
      summary: `Updated AI tool "${updated.name}" (${updated.status})`,
    });
    res.json(updated);
  } catch (error) {
    console.error('Admin update AI tool error:', error);
    res.status(500).json({ error: 'Unable to update AI tool.' });
  }
});

apiRouter.delete('/admin/ai-tools/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid AI tool ID.' });
  }
  try {
    const [deleted] = await db.delete(aiTools).where(eq(aiTools.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'AI tool not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'delete',
      entityType: 'ai_tool',
      entityId: id,
      summary: `Deleted AI tool "${deleted.name}"`,
    });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete AI tool error:', error);
    res.status(500).json({ error: 'Unable to delete AI tool.' });
  }
});

// Admin Games CRUD
const adminGameSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(1000),
  genre: z.string().trim().min(2).max(60),
  platform: z.string().trim().min(2).max(120),
  coverImage: optionalSafeImageSchema,
  officialUrl: safeExternalUrlSchema,
  reviewSummary: z.string().trim().max(1000).optional(),
  pcRequirements: z
    .object({
      minimumCpu: z.string().trim().min(2),
      minimumGpu: z.string().trim().min(2),
      minimumRam: z.string().trim().min(2),
      recommendedCpu: z.string().trim().min(2),
      recommendedGpu: z.string().trim().min(2),
      recommendedRam: z.string().trim().min(2),
      storage: z.string().trim().min(2),
      estimatedPerformanceNote: z.string().trim().min(2),
    })
    .optional()
    .nullable(),
  featured: z.boolean().optional(),
  status: z.enum(['published', 'draft']).optional(),
});

apiRouter.post('/admin/games', requireAdmin, async (req: AuthRequest, res) => {
  const parsed = adminGameSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid game payload.' });
  }
  try {
    const slug = `${slugify(parsed.data.name) || 'game'}-${Date.now().toString(36).slice(-4)}`;
    const [created] = await db
      .insert(games)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        genre: parsed.data.genre,
        platform: parsed.data.platform,
        coverImage: parsed.data.coverImage || null,
        officialUrl: parsed.data.officialUrl,
        reviewSummary: parsed.data.reviewSummary || '',
        pcRequirements: parsed.data.pcRequirements || null,
        featured: parsed.data.featured ?? false,
        status: parsed.data.status ?? 'published',
      })
      .returning();
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'create',
      entityType: 'game',
      entityId: created.id,
      summary: `Added game "${created.name}"`,
    });
    res.status(201).json(created);
  } catch (error) {
    console.error('Admin create game error:', error);
    res.status(500).json({ error: 'Unable to create game.' });
  }
});

apiRouter.patch('/admin/games/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid game ID.' });
  }
  const parsed = adminGameSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
  }
  try {
    const [updated] = await db.update(games).set(parsed.data).where(eq(games.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'Game not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'update',
      entityType: 'game',
      entityId: updated.id,
      summary: `Updated game "${updated.name}" (${updated.status})`,
    });
    res.json(updated);
  } catch (error) {
    console.error('Admin update game error:', error);
    res.status(500).json({ error: 'Unable to update game.' });
  }
});

apiRouter.delete('/admin/games/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid game ID.' });
  }
  try {
    const [deleted] = await db.delete(games).where(eq(games.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Game not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'delete',
      entityType: 'game',
      entityId: id,
      summary: `Deleted game "${deleted.name}"`,
    });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete game error:', error);
    res.status(500).json({ error: 'Unable to delete game.' });
  }
});

// Admin Skill Quest CRUD
const adminChallengeSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(800),
  categoryId: z.string().uuid().optional().nullable(),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  estimatedMinutes: z.number().int().min(5).max(600).optional(),
  objectives: z.array(z.string().trim().min(2).max(160)).max(10).optional(),
  instructions: z.string().trim().min(15).max(10000),
  status: z.enum(['published', 'draft']).optional(),
});

apiRouter.post('/admin/challenges', requireAdmin, async (req: AuthRequest, res) => {
  const parsed = adminChallengeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid challenge payload.' });
  }
  try {
    const slug = `${slugify(parsed.data.title) || 'quest'}-${Date.now().toString(36).slice(-4)}`;
    const [created] = await db
      .insert(skillChallenges)
      .values({
        title: parsed.data.title,
        slug,
        description: parsed.data.description,
        categoryId: parsed.data.categoryId || null,
        difficulty: parsed.data.difficulty,
        estimatedMinutes: parsed.data.estimatedMinutes ?? 45,
        objectives: parsed.data.objectives || [],
        instructions: parsed.data.instructions,
        status: parsed.data.status ?? 'published',
      })
      .returning();
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'create',
      entityType: 'skill_challenge',
      entityId: created.id,
      summary: `Created Skill Quest "${created.title}"`,
    });
    res.status(201).json(created);
  } catch (error) {
    console.error('Admin create challenge error:', error);
    res.status(500).json({ error: 'Unable to create challenge.' });
  }
});

apiRouter.patch('/admin/challenges/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid challenge ID.' });
  }
  const parsed = adminChallengeSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
  }
  try {
    const [updated] = await db
      .update(skillChallenges)
      .set(parsed.data)
      .where(eq(skillChallenges.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Challenge not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'update',
      entityType: 'skill_challenge',
      entityId: updated.id,
      summary: `Updated Skill Quest "${updated.title}" (${updated.status})`,
    });
    res.json(updated);
  } catch (error) {
    console.error('Admin update challenge error:', error);
    res.status(500).json({ error: 'Unable to update challenge.' });
  }
});

apiRouter.delete('/admin/challenges/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid challenge ID.' });
  }
  try {
    const [deleted] = await db.delete(skillChallenges).where(eq(skillChallenges.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Challenge not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'delete',
      entityType: 'skill_challenge',
      entityId: id,
      summary: `Deleted Skill Quest "${deleted.title}"`,
    });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete challenge error:', error);
    res.status(500).json({ error: 'Unable to delete challenge.' });
  }
});

// Admin Creator Showcase Moderation
apiRouter.patch('/admin/projects/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid project ID.' });
  }
  const modSchema = z.object({
    moderationStatus: z.enum(['pending', 'approved', 'rejected']),
    moderationNote: z.string().trim().max(400).optional().nullable(),
  });
  const parsed = modSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid moderation status.' });
  }
  try {
    const [updated] = await db
      .update(creatorProjects)
      .set({
        moderationStatus: parsed.data.moderationStatus,
        moderationNote: parsed.data.moderationNote ?? null,
        reviewedAt: new Date(),
      })
      .where(eq(creatorProjects.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Submission not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: parsed.data.moderationStatus,
      entityType: 'creator_project',
      entityId: updated.id,
      summary: `Marked creator project "${updated.title}" as ${updated.moderationStatus}`,
    });
    res.json(updated);
  } catch (error) {
    console.error('Admin moderate project error:', error);
    res.status(500).json({ error: 'Unable to update moderation status.' });
  }
});

apiRouter.delete('/admin/projects/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid project ID.' });
  }
  try {
    const [deleted] = await db.delete(creatorProjects).where(eq(creatorProjects.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Submission not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'delete',
      entityType: 'creator_project',
      entityId: id,
      summary: `Deleted creator project "${deleted.title}"`,
    });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete project error:', error);
    res.status(500).json({ error: 'Unable to delete project.' });
  }
});

// Admin Weekly Drop CRUD
const adminWeeklyDropSchema = z.object({
  issueNumber: z.number().int().min(1).max(9999),
  weekLabel: z.string().trim().min(3).max(80),
  slotType: z.enum(['ai', 'gaming', 'technology', 'website', 'learning']),
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(10).max(800),
  url: safeExternalUrlSchema,
  highlightNote: z.string().trim().max(240).optional(),
  status: z.enum(['published', 'draft']).optional(),
});

apiRouter.post('/admin/weekly-drops', requireAdmin, async (req: AuthRequest, res) => {
  const parsed = adminWeeklyDropSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid Weekly Drop entry.' });
  }
  try {
    const [created] = await db
      .insert(weeklyDrops)
      .values({
        issueNumber: parsed.data.issueNumber,
        weekLabel: parsed.data.weekLabel,
        slotType: parsed.data.slotType,
        title: parsed.data.title,
        summary: parsed.data.summary,
        url: parsed.data.url,
        highlightNote: parsed.data.highlightNote || '',
        status: parsed.data.status ?? 'published',
        publishedAt: new Date(),
      })
      .returning();
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'create',
      entityType: 'weekly_drop',
      entityId: created.id,
      summary: `Added Weekly Drop #${created.issueNumber} (${created.slotType}): "${created.title}"`,
    });
    res.status(201).json(created);
  } catch (error) {
    console.error('Admin create weekly drop error:', error);
    res.status(500).json({ error: 'Unable to create Weekly Drop item.' });
  }
});

apiRouter.patch('/admin/weekly-drops/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid Weekly Drop ID.' });
  }
  const parsed = adminWeeklyDropSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
  }
  try {
    const [updated] = await db
      .update(weeklyDrops)
      .set(parsed.data)
      .where(eq(weeklyDrops.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Weekly Drop item not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'update',
      entityType: 'weekly_drop',
      entityId: updated.id,
      summary: `Updated Weekly Drop "${updated.title}" (${updated.status})`,
    });
    res.json(updated);
  } catch (error) {
    console.error('Admin update weekly drop error:', error);
    res.status(500).json({ error: 'Unable to update Weekly Drop item.' });
  }
});

apiRouter.delete('/admin/weekly-drops/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid Weekly Drop ID.' });
  }
  try {
    const [deleted] = await db.delete(weeklyDrops).where(eq(weeklyDrops.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: 'Weekly Drop item not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'delete',
      entityType: 'weekly_drop',
      entityId: id,
      summary: `Deleted Weekly Drop "${deleted.title}"`,
    });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete weekly drop error:', error);
    res.status(500).json({ error: 'Unable to delete Weekly Drop item.' });
  }
});

// Admin Newsletter, Users, Contact Messages
apiRouter.patch('/admin/newsletter/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid subscriber ID.' });
  }
  const status = req.body?.subscriptionStatus;
  if (status !== 'active' && status !== 'unsubscribed') {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  try {
    const [updated] = await db
      .update(newsletterSubscribers)
      .set({ subscriptionStatus: status })
      .where(eq(newsletterSubscribers.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Subscriber not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'update',
      entityType: 'newsletter_subscriber',
      entityId: id,
      summary: `Updated subscriber ${updated.email} to ${status}`,
    });
    res.json(updated);
  } catch (error) {
    console.error('Admin newsletter update error:', error);
    res.status(500).json({ error: 'Unable to update subscriber.' });
  }
});

apiRouter.delete('/admin/newsletter/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid subscriber ID.' });
  }
  try {
    const [deleted] = await db
      .delete(newsletterSubscribers)
      .where(eq(newsletterSubscribers.id, id))
      .returning();
    if (!deleted) return res.status(404).json({ error: 'Subscriber not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'delete',
      entityType: 'newsletter_subscriber',
      entityId: id,
      summary: `Removed subscriber ${deleted.email}`,
    });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin newsletter delete error:', error);
    res.status(500).json({ error: 'Unable to remove subscriber.' });
  }
});

apiRouter.patch('/admin/users/:id/role', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }
  const role = req.body?.role;
  if (role !== 'admin' && role !== 'member') {
    return res.status(400).json({ error: 'Role must be admin or member.' });
  }
  if (id === req.profile!.id && role !== 'admin') {
    return res.status(400).json({ error: 'You cannot remove your own administrator role.' });
  }
  try {
    const [updated] = await db
      .update(profiles)
      .set({ role, updatedAt: new Date() })
      .where(eq(profiles.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    await recordAuditLog({
      actorId: req.profile!.id,
      actorEmail: req.profile!.email,
      action: 'role_change',
      entityType: 'profile',
      entityId: id,
      summary: `Changed role for ${updated.email} to ${role}`,
    });
    res.json(updated);
  } catch (error) {
    console.error('Admin role update error:', error);
    res.status(500).json({ error: 'Unable to update user role.' });
  }
});

apiRouter.patch('/admin/messages/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = String(req.params.id || '');
  if (!z.string().uuid().safeParse(id).success) {
    return res.status(400).json({ error: 'Invalid message ID.' });
  }
  const status = req.body?.status;
  if (!['new', 'read', 'resolved'].includes(status)) {
    return res.status(400).json({ error: 'Invalid message status.' });
  }
  try {
    const [updated] = await db
      .update(contactMessages)
      .set({ status })
      .where(eq(contactMessages.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Message not found.' });
    res.json(updated);
  } catch (error) {
    console.error('Admin message update error:', error);
    res.status(500).json({ error: 'Unable to update message.' });
  }
});
