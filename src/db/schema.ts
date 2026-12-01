import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    uid: text('uid').notNull().unique(),
    displayName: text('display_name').notNull(),
    email: text('email').notNull(),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),
    role: text('role').notNull().default('member'), // 'member' | 'admin'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('profiles_email_idx').on(table.email)]
);

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    section: text('section').notNull().default('general'), // 'radar' | 'ai' | 'gaming' | 'tech' | 'skill' | 'showcase' | 'general'
    description: text('description').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('categories_section_idx').on(table.section)]
);

export const articles = pgTable(
  'articles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    section: text('section').notNull().default('radar'), // 'radar' | 'gaming' | 'tech' | 'creator'
    excerpt: text('excerpt').notNull(),
    content: text('content').notNull(),
    coverImage: text('cover_image'),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    authorId: uuid('author_id').references(() => profiles.id, { onDelete: 'set null' }),
    authorName: text('author_name').notNull().default('ZanFest Editorial'),
    readTimeMinutes: integer('read_time_minutes').notNull().default(4),
    featured: boolean('featured').notNull().default(false),
    externalUrl: text('external_url'),
    status: text('status').notNull().default('published'), // 'published' | 'draft'
    publishedAt: timestamp('published_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('articles_section_status_idx').on(table.section, table.status),
    index('articles_category_idx').on(table.categoryId),
  ]
);

export const aiTools = pgTable(
  'ai_tools',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    officialUrl: text('official_url').notNull(),
    logoUrl: text('logo_url'),
    pricingType: text('pricing_type').notNull().default('Freemium'), // 'Free' | 'Freemium' | 'Paid' | 'Open Source' | 'Pricing on site'
    features: jsonb('features').$type<string[]>().notNull().default([]),
    featured: boolean('featured').notNull().default(false),
    status: text('status').notNull().default('published'),
    verifiedAt: timestamp('verified_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('ai_tools_category_idx').on(table.categoryId),
    index('ai_tools_status_idx').on(table.status),
  ]
);

export interface GamePcRequirements {
  minimumCpu: string;
  minimumGpu: string;
  minimumRam: string;
  recommendedCpu: string;
  recommendedGpu: string;
  recommendedRam: string;
  storage: string;
  estimatedPerformanceNote: string;
}

export const games = pgTable(
  'games',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull(),
    genre: text('genre').notNull(),
    platform: text('platform').notNull(),
    coverImage: text('cover_image'),
    officialUrl: text('official_url').notNull(),
    reviewSummary: text('review_summary').notNull().default(''),
    pcRequirements: jsonb('pc_requirements').$type<GamePcRequirements | null>(),
    featured: boolean('featured').notNull().default(false),
    status: text('status').notNull().default('published'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('games_genre_idx').on(table.genre)]
);

export const bookmarks = pgTable(
  'bookmarks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    contentType: text('content_type').notNull(), // 'article' | 'ai_tool' | 'game' | 'challenge' | 'project'
    contentId: uuid('content_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('bookmarks_user_content_uniq').on(table.userId, table.contentType, table.contentId),
    index('bookmarks_user_idx').on(table.userId),
  ]
);

export const skillChallenges = pgTable(
  'skill_challenges',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    difficulty: text('difficulty').notNull().default('Beginner'), // 'Beginner' | 'Intermediate' | 'Advanced'
    estimatedMinutes: integer('estimated_minutes').notNull().default(45),
    objectives: jsonb('objectives').$type<string[]>().notNull().default([]),
    instructions: text('instructions').notNull(),
    status: text('status').notNull().default('published'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('skill_challenges_category_idx').on(table.categoryId)]
);

export const userProgress = pgTable(
  'user_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    challengeId: uuid('challenge_id')
      .notNull()
      .references(() => skillChallenges.id, { onDelete: 'cascade' }),
    completionStatus: text('completion_status').notNull().default('not_started'), // 'not_started' | 'in_progress' | 'completed'
    completedAt: timestamp('completed_at'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('user_progress_user_challenge_uniq').on(table.userId, table.challengeId),
    index('user_progress_user_idx').on(table.userId),
  ]
);

export const creatorProjects = pgTable(
  'creator_projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => profiles.id, { onDelete: 'set null' }),
    creatorName: text('creator_name').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    previewImage: text('preview_image'),
    projectUrl: text('project_url').notNull(),
    moderationStatus: text('moderation_status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
    moderationNote: text('moderation_note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    reviewedAt: timestamp('reviewed_at'),
  },
  (table) => [index('creator_projects_status_idx').on(table.moderationStatus)]
);

export const weeklyDrops = pgTable(
  'weekly_drops',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    issueNumber: integer('issue_number').notNull().default(1),
    weekLabel: text('week_label').notNull(),
    slotType: text('slot_type').notNull(), // 'ai' | 'gaming' | 'technology' | 'website' | 'learning'
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    url: text('url').notNull(),
    highlightNote: text('highlight_note').notNull().default(''),
    status: text('status').notNull().default('published'),
    publishedAt: timestamp('published_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('weekly_drops_issue_idx').on(table.issueNumber)]
);

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  subscriptionStatus: text('subscription_status').notNull().default('active'), // 'active' | 'unsubscribed'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'), // 'new' | 'read' | 'resolved'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorId: uuid('actor_id').references(() => profiles.id, { onDelete: 'set null' }),
    actorEmail: text('actor_email').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    summary: text('summary').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('audit_logs_created_idx').on(table.createdAt)]
);

export const productivityItems = pgTable(
  'productivity_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    itemType: text('item_type').notNull(), // 'task' | 'goal' | 'study_block'
    title: text('title').notNull(),
    details: text('details').notNull().default(''),
    targetValue: integer('target_value').notNull().default(100),
    currentValue: integer('current_value').notNull().default(0),
    completed: boolean('completed').notNull().default(false),
    dueLabel: text('due_label'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('productivity_items_user_idx').on(table.userId)]
);

// Relations
export const profilesRelations = relations(profiles, ({ many }) => ({
  articles: many(articles),
  bookmarks: many(bookmarks),
  progress: many(userProgress),
  projects: many(creatorProjects),
  productivityItems: many(productivityItems),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  articles: many(articles),
  aiTools: many(aiTools),
  skillChallenges: many(skillChallenges),
  creatorProjects: many(creatorProjects),
}));

export const articlesRelations = relations(articles, ({ one }) => ({
  category: one(categories, {
    fields: [articles.categoryId],
    references: [categories.id],
  }),
  author: one(profiles, {
    fields: [articles.authorId],
    references: [profiles.id],
  }),
}));

export const aiToolsRelations = relations(aiTools, ({ one }) => ({
  category: one(categories, {
    fields: [aiTools.categoryId],
    references: [categories.id],
  }),
}));

export const skillChallengesRelations = relations(skillChallenges, ({ one, many }) => ({
  category: one(categories, {
    fields: [skillChallenges.categoryId],
    references: [categories.id],
  }),
  progress: many(userProgress),
}));

export const creatorProjectsRelations = relations(creatorProjects, ({ one }) => ({
  category: one(categories, {
    fields: [creatorProjects.categoryId],
    references: [categories.id],
  }),
  user: one(profiles, {
    fields: [creatorProjects.userId],
    references: [profiles.id],
  }),
}));
