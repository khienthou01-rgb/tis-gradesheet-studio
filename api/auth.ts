import crypto from 'node:crypto';
import {
  ensureSchema,
  getSessionUser,
  getSql,
  isCloudConfigured,
  mapUserRow,
} from './_lib/db.js';
import {
  hashPassword,
  jsonResponse,
  makeClearSessionCookie,
  makeSessionCookie,
  signSessionToken,
  verifyPassword,
} from './_lib/security.js';

export async function GET(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ cloudEnabled: false, needsSetup: false, user: null });
  }
  try {
    await ensureSchema();
    const sql = getSql();
    const countRows = (await sql`SELECT COUNT(*)::int AS cnt FROM tis_users`) as Array<{
      cnt: number;
    }>;
    const needsSetup = Number(countRows[0]?.cnt ?? 0) === 0;
    const user = needsSetup ? null : await getSessionUser(request);
    return jsonResponse({ cloudEnabled: true, needsSetup, user });
  } catch (err) {
    return jsonResponse({
      cloudEnabled: false,
      needsSetup: false,
      user: null,
      error: err instanceof Error ? err.message : 'Database connection error',
    });
  }
}

export async function POST(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const action = url.searchParams.get('action') || '';

  if (action === 'logout') {
    return jsonResponse(
      { ok: true },
      200,
      { 'Set-Cookie': makeClearSessionCookie(request) }
    );
  }

  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const body = (await request.json()) as {
      username?: string;
      fullName?: string;
      password?: string;
    };

    const username = (body.username || '').trim().toLowerCase();
    const password = body.password || '';

    if (action === 'setup') {
      const countRows = (await sql`SELECT COUNT(*)::int AS cnt FROM tis_users`) as Array<{
        cnt: number;
      }>;
      if (Number(countRows[0]?.cnt ?? 0) > 0) {
        return jsonResponse(
          { error: 'ប្រព័ន្ធមានគណនី Admin រួចហើយ! សូមចូលប្រព័ន្ធតាមទំព័រ Login។' },
          409
        );
      }
      if (username.length < 3) {
        return jsonResponse({ error: 'ឈ្មោះគណនី (Username) ត្រូវមានយ៉ាងតិច ៣ តួអក្សរ។' }, 400);
      }
      if (password.length < 6) {
        return jsonResponse({ error: 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។' }, 400);
      }

      const id = `usr_${crypto.randomUUID().slice(0, 12)}`;
      const fullName = (body.fullName || '').trim() || 'TIS Administrator';
      const passwordHash = hashPassword(password);

      const inserted = (await sql`
        INSERT INTO tis_users (id, username, full_name, role, assigned_classes, password_hash, is_active)
        VALUES (${id}, ${username}, ${fullName}, 'admin', ${JSON.stringify(['*'])}::jsonb, ${passwordHash}, TRUE)
        RETURNING id, username, full_name, role, assigned_classes, is_active, created_at
      `) as Array<Record<string, unknown>>;

      const user = mapUserRow(inserted[0]);
      const token = signSessionToken(user.id);
      return jsonResponse({ user }, 201, {
        'Set-Cookie': makeSessionCookie(token, request),
      });
    }

    if (action === 'login') {
      if (!username || !password) {
        return jsonResponse({ error: 'សូមបញ្ចូលឈ្មោះគណនី និងពាក្យសម្ងាត់។' }, 400);
      }
      const rows = (await sql`
        SELECT id, username, full_name, role, assigned_classes, password_hash, is_active, created_at
        FROM tis_users
        WHERE username = ${username}
        LIMIT 1
      `) as Array<Record<string, unknown>>;

      if (!rows[0]) {
        return jsonResponse({ error: 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។' }, 401);
      }
      if (!rows[0].is_active) {
        return jsonResponse({ error: 'គណនីនេះត្រូវបានផ្អាក។ សូមទាក់ទង Admin / IT។' }, 403);
      }
      if (!verifyPassword(password, String(rows[0].password_hash || ''))) {
        return jsonResponse({ error: 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ។' }, 401);
      }

      const user = mapUserRow(rows[0]);
      const token = signSessionToken(user.id);
      return jsonResponse({ user }, 200, {
        'Set-Cookie': makeSessionCookie(token, request),
      });
    }

    return jsonResponse({ error: 'Invalid auth action.' }, 400);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'មានបញ្ហាម៉ាស៊ីនមេ (Server Error)' },
      500
    );
  }
}
