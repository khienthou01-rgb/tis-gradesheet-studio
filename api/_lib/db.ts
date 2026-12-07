import { neon } from '@neondatabase/serverless';
import { parseCookies, SESSION_COOKIE_NAME, verifySessionToken } from './security.js';

export interface DbUser {
  id: string;
  username: string;
  fullName: string;
  role: 'admin' | 'teacher';
  assignedClasses: string[];
  isActive: boolean;
  createdAt?: string;
}

let schemaReady = false;

export function isCloudConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

export function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(url);
}

export async function ensureSchema(): Promise<void> {
  if (schemaReady) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS tis_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'teacher')),
      assigned_classes JSONB NOT NULL DEFAULT '[]'::jsonb,
      password_hash TEXT NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS tis_sheets (
      id TEXT PRIMARY KEY,
      base_class TEXT NOT NULL,
      program TEXT NOT NULL,
      exam_type TEXT NOT NULL,
      month TEXT NOT NULL,
      year TEXT NOT NULL,
      is_locked BOOLEAN NOT NULL DEFAULT FALSE,
      data JSONB NOT NULL,
      updated_by TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS tis_app_release (
      id TEXT PRIMARY KEY,
      version TEXT NOT NULL,
      release_notes TEXT NOT NULL DEFAULT '',
      force_update BOOLEAN NOT NULL DEFAULT FALSE,
      android_apk_url TEXT NOT NULL DEFAULT '',
      ios_ipa_url TEXT NOT NULL DEFAULT '',
      updated_by TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  schemaReady = true;
}

export function mapUserRow(row: Record<string, unknown>): DbUser {
  const rawClasses = row.assigned_classes;
  const assignedClasses = Array.isArray(rawClasses)
    ? rawClasses.filter((c): c is string => typeof c === 'string')
    : [];
  return {
    id: String(row.id),
    username: String(row.username),
    fullName: String(row.full_name),
    role: row.role === 'admin' ? 'admin' : 'teacher',
    assignedClasses,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

export async function getSessionUser(request: Request): Promise<DbUser | null> {
  if (!isCloudConfigured()) return null;
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, username, full_name, role, assigned_classes, is_active, created_at
    FROM tis_users
    WHERE id = ${payload.uid}
    LIMIT 1
  `) as Array<Record<string, unknown>>;

  if (!rows[0]) return null;
  const user = mapUserRow(rows[0]);
  if (!user.isActive) return null;
  return user;
}

export function normalizeBaseClass(tabName: string, gradeLevel: string): string {
  const stripped = tabName.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return stripped || gradeLevel.trim() || 'Untitled Class';
}

export function canUserAccessClass(user: DbUser, baseClass: string): boolean {
  if (user.role === 'admin') return true;
  if (user.assignedClasses.includes('*')) return true;
  const target = baseClass.trim().toLowerCase();
  return user.assignedClasses.some((c) => c.trim().toLowerCase() === target);
}
