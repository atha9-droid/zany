const BLOCKED_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '169.254.169.254',
]);

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return false;
  }
  if (parts[0] === 10) return true;
  if (parts[0] === 127) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  if (parts[0] === 169 && parts[1] === 254) return true;
  return false;
}

export function isSafeExternalUrl(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (BLOCKED_HOSTS.has(host) || host.endsWith('.local') || isPrivateIpv4(host)) {
      return false;
    }
    return host.includes('.');
  } catch {
    return false;
  }
}

export function isSafeImageUrl(raw: string | null | undefined): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return /^\/src\/assets\/images\/[a-zA-Z0-9._-]+$/.test(trimmed);
  }
  return isSafeExternalUrl(trimmed);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export interface TextMetrics {
  words: number;
  characters: number;
  charactersWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeMinutes: number;
  speakingTimeMinutes: number;
}

export function analyzeTextMetrics(text: string): TextMetrics {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      characters: 0,
      charactersWithoutSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      readingTimeMinutes: 0,
      speakingTimeMinutes: 0,
    };
  }
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const characters = text.length;
  const charactersWithoutSpaces = text.replace(/\s/g, '').length;
  const sentences = trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
  const paragraphs = trimmed
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean).length;

  return {
    words,
    characters,
    charactersWithoutSpaces,
    sentences,
    paragraphs,
    readingTimeMinutes: Math.max(1, Math.ceil(words / 225)),
    speakingTimeMinutes: Math.max(1, Math.ceil(words / 135)),
  };
}

export interface StudySessionPlan {
  sessions: number;
  totalFocusMinutes: number;
  totalBreakMinutes: number;
  totalElapsedMinutes: number;
}

export function calculateStudyPlan(
  targetMinutes: number,
  focusBlockMinutes: number,
  breakMinutes: number
): StudySessionPlan {
  const safeTarget = Math.max(10, Math.min(720, Math.round(targetMinutes)));
  const safeFocus = Math.max(10, Math.min(120, Math.round(focusBlockMinutes)));
  const safeBreak = Math.max(0, Math.min(30, Math.round(breakMinutes)));

  const sessions = Math.max(1, Math.ceil(safeTarget / safeFocus));
  const totalFocusMinutes = sessions * safeFocus;
  const totalBreakMinutes = Math.max(0, sessions - 1) * safeBreak;

  return {
    sessions,
    totalFocusMinutes,
    totalBreakMinutes,
    totalElapsedMinutes: totalFocusMinutes + totalBreakMinutes,
  };
}

export interface FreelanceRateEstimate {
  effectiveAnnualTarget: number;
  billableHoursPerYear: number;
  recommendedHourlyRate: number;
  recommendedDayRate: number;
}

export function calculateFreelanceRate(params: {
  annualIncomeGoal: number;
  billableHoursPerWeek: number;
  workingWeeksPerYear: number;
  taxAndOverheadPercent: number;
}): FreelanceRateEstimate {
  const goal = Math.max(1000, params.annualIncomeGoal);
  const hoursPerWeek = Math.max(1, Math.min(80, params.billableHoursPerWeek));
  const weeks = Math.max(1, Math.min(52, params.workingWeeksPerYear));
  const overhead = Math.max(0, Math.min(60, params.taxAndOverheadPercent));

  const effectiveAnnualTarget = Math.round(goal / (1 - overhead / 100));
  const billableHoursPerYear = hoursPerWeek * weeks;
  const recommendedHourlyRate = Math.ceil(effectiveAnnualTarget / billableHoursPerYear);
  const recommendedDayRate = recommendedHourlyRate * 8;

  return {
    effectiveAnnualTarget,
    billableHoursPerYear,
    recommendedHourlyRate,
    recommendedDayRate,
  };
}

export function calculateCompletionPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((completed / total) * 100)));
}
