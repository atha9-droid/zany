export type RouteId =
  | 'home'
  | 'radar'
  | 'ai-hub'
  | 'gaming'
  | 'tech'
  | 'creator-toolkit'
  | 'skill-quest'
  | 'productivity'
  | 'showcase'
  | 'weekly-drop'
  | 'about'
  | 'contact'
  | 'dashboard'
  | 'admin';

export interface Profile {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
  role: 'member' | 'admin' | string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  section: string;
  description: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  section: 'radar' | 'gaming' | 'tech' | 'creator' | string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  categoryId: string | null;
  authorName: string;
  readTimeMinutes: number;
  featured: boolean;
  externalUrl: string | null;
  status: 'published' | 'draft' | string;
  publishedAt: string | null;
  createdAt: string;
}

export interface AiTool {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string | null;
  officialUrl: string;
  logoUrl: string | null;
  pricingType: string;
  features: string[];
  featured: boolean;
  status: string;
  verifiedAt: string;
}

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

export interface Game {
  id: string;
  name: string;
  slug: string;
  description: string;
  genre: string;
  platform: string;
  coverImage: string | null;
  officialUrl: string;
  reviewSummary: string;
  pcRequirements: GamePcRequirements | null;
  featured: boolean;
  status: string;
  createdAt: string;
}

export interface SkillChallenge {
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string | null;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | string;
  estimatedMinutes: number;
  objectives: string[];
  instructions: string;
  status: string;
  userStatus?: 'not_started' | 'in_progress' | 'completed';
}

export interface CreatorProject {
  id: string;
  creatorName: string;
  title: string;
  description: string;
  categoryId: string | null;
  previewImage: string | null;
  projectUrl: string;
  moderationStatus: 'pending' | 'approved' | 'rejected' | string;
  moderationNote?: string | null;
  createdAt: string;
}

export interface WeeklyDropItem {
  id: string;
  issueNumber: number;
  weekLabel: string;
  slotType: 'ai' | 'gaming' | 'technology' | 'website' | 'learning' | string;
  title: string;
  summary: string;
  url: string;
  highlightNote: string;
  status: string;
  publishedAt: string;
}

export interface SearchResult {
  id: string;
  type: 'article' | 'ai_tool' | 'game' | 'challenge' | 'project';
  section: string;
  title: string;
  subtitle: string;
  slug?: string;
  url?: string | null;
  date: string;
}

export interface BookmarkKey {
  contentType: string;
  contentId: string;
}

export interface HydratedBookmark {
  id: string;
  contentType: string;
  contentId: string;
  createdAt: string;
  item: {
    title: string;
    subtitle: string;
    section: string;
    slug?: string;
    url?: string;
  } | null;
}

export interface ProductivityItem {
  id: string;
  itemType: 'task' | 'goal' | 'study_block';
  title: string;
  details: string;
  targetValue: number;
  currentValue: number;
  completed: boolean;
  dueLabel: string | null;
}

export interface BootstrapData {
  categories: Category[];
  trendingArticles: Article[];
  featuredTools: AiTool[];
  totalAiTools?: number;
  featuredGames: Game[];
  techArticles: Article[];
  creatorArticles: Article[];
  challengesPreview: SkillChallenge[];
  latestWeeklyDrop: WeeklyDropItem[];
  approvedProjects: CreatorProject[];
  userBookmarks: BookmarkKey[];
}
