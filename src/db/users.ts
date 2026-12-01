import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { auditLogs, profiles } from './schema.ts';

const BUILTIN_ADMIN_EMAILS = ['eagleath79083@gmail.com'];

export function isAllowlistedAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const envEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return BUILTIN_ADMIN_EMAILS.includes(normalized) || envEmails.includes(normalized);
}

export async function getOrCreateProfile(params: {
  uid: string;
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}) {
  const email = params.email.trim().toLowerCase();
  const displayName =
    params.displayName?.trim() || email.split('@')[0] || 'ZanFest Explorer';
  const defaultRole = isAllowlistedAdminEmail(email) ? 'admin' : 'member';

  try {
    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, params.uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      const nextRole =
        current.role === 'admin' || isAllowlistedAdminEmail(email) ? 'admin' : current.role;
      const updated = await db
        .update(profiles)
        .set({
          email,
          avatarUrl: params.avatarUrl || current.avatarUrl,
          role: nextRole,
          updatedAt: new Date(),
        })
        .where(eq(profiles.uid, params.uid))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(profiles)
      .values({
        uid: params.uid,
        email,
        displayName,
        avatarUrl: params.avatarUrl || null,
        role: defaultRole,
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database profile sync failed:', error);
    throw new Error('Unable to synchronize user profile right now.', { cause: error });
  }
}

export async function recordAuditLog(params: {
  actorId: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
}) {
  try {
    await db.insert(auditLogs).values({
      actorId: params.actorId,
      actorEmail: params.actorEmail,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId || null,
      summary: params.summary,
    });
  } catch (error) {
    console.error('Audit log insert failed:', error);
  }
}
