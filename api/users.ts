import crypto from 'node:crypto';
import {
  ensureSchema,
  getSessionUser,
  getSql,
  isCloudConfigured,
  mapUserRow,
} from './_lib/db.js';
import { hashPassword, jsonResponse, verifyPassword } from './_lib/security.js';

export async function GET(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const actor = await getSessionUser(request);
  if (!actor) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);
  if (actor.role !== 'admin') {
    return jsonResponse({ error: 'មានតែ Admin ប៉ុណ្ណោះដែលអាចគ្រប់គ្រងគណនីគ្រូបាន។' }, 403);
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT id, username, full_name, role, assigned_classes, is_active, created_at
      FROM tis_users
      ORDER BY role ASC, created_at ASC
    `) as Array<Record<string, unknown>>;
    return jsonResponse({ users: rows.map(mapUserRow) });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to load users.' },
      500
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const actor = await getSessionUser(request);
  if (!actor) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);
  if (actor.role !== 'admin') {
    return jsonResponse({ error: 'មានតែ Admin ប៉ុណ្ណោះដែលអាចបង្កើតគណនីថ្មីបាន។' }, 403);
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const body = (await request.json()) as {
      username?: string;
      fullName?: string;
      password?: string;
      role?: 'admin' | 'teacher';
      assignedClasses?: string[];
    };

    const username = (body.username || '').trim().toLowerCase();
    const fullName = (body.fullName || '').trim();
    const password = body.password || '';
    const role = body.role === 'admin' ? 'admin' : 'teacher';
    const assignedClasses =
      role === 'admin'
        ? ['*']
        : Array.isArray(body.assignedClasses)
          ? body.assignedClasses.map((c) => c.trim()).filter(Boolean)
          : [];

    if (username.length < 3) {
      return jsonResponse({ error: 'ឈ្មោះគណនី (Username) ត្រូវមានយ៉ាងតិច ៣ តួអក្សរ។' }, 400);
    }
    if (!fullName) {
      return jsonResponse({ error: 'សូមបញ្ចូលឈ្មោះពេញរបស់គ្រូ។' }, 400);
    }
    if (password.length < 6) {
      return jsonResponse({ error: 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។' }, 400);
    }

    const dup = (await sql`
      SELECT id FROM tis_users WHERE username = ${username} LIMIT 1
    `) as Array<{ id: string }>;
    if (dup.length > 0) {
      return jsonResponse({ error: `ឈ្មោះគណនី «${username}» មានរួចហើយ។` }, 409);
    }

    const id = `usr_${crypto.randomUUID().slice(0, 12)}`;
    const passwordHash = hashPassword(password);
    const inserted = (await sql`
      INSERT INTO tis_users (id, username, full_name, role, assigned_classes, password_hash, is_active)
      VALUES (${id}, ${username}, ${fullName}, ${role}, ${JSON.stringify(assignedClasses)}::jsonb, ${passwordHash}, TRUE)
      RETURNING id, username, full_name, role, assigned_classes, is_active, created_at
    `) as Array<Record<string, unknown>>;

    return jsonResponse({ user: mapUserRow(inserted[0]) }, 201);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to create user.' },
      500
    );
  }
}

export async function PATCH(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const actor = await getSessionUser(request);
  if (!actor) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);

  try {
    await ensureSchema();
    const sql = getSql();
    const body = (await request.json()) as {
      id?: string;
      fullName?: string;
      role?: 'admin' | 'teacher';
      assignedClasses?: string[];
      isActive?: boolean;
      newPassword?: string;
      currentPassword?: string;
    };

    const targetId = body.id || actor.id;
    const isSelf = targetId === actor.id;

    // Non-admins can ONLY change their own password
    if (actor.role !== 'admin') {
      if (!isSelf || !body.newPassword) {
        return jsonResponse({ error: 'អ្នកអាចប្តូរតែពាក្យសម្ងាត់ផ្ទាល់ខ្លួនប៉ុណ្ណោះ។' }, 403);
      }
      if (body.newPassword.length < 6) {
        return jsonResponse({ error: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។' }, 400);
      }
      const selfRows = (await sql`
        SELECT password_hash FROM tis_users WHERE id = ${actor.id} LIMIT 1
      `) as Array<{ password_hash: string }>;
      if (
        !body.currentPassword ||
        !verifyPassword(body.currentPassword, selfRows[0]?.password_hash || '')
      ) {
        return jsonResponse({ error: 'ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវទេ។' }, 400);
      }
      const nextHash = hashPassword(body.newPassword);
      await sql`
        UPDATE tis_users
        SET password_hash = ${nextHash}, updated_at = NOW()
        WHERE id = ${actor.id}
      `;
      return jsonResponse({ ok: true });
    }

    // Admin updating any user
    const existingRows = (await sql`
      SELECT id, username, full_name, role, assigned_classes, is_active, created_at
      FROM tis_users
      WHERE id = ${targetId}
      LIMIT 1
    `) as Array<Record<string, unknown>>;

    if (!existingRows[0]) {
      return jsonResponse({ error: 'រកមិនឃើញគណនីនេះទេ។' }, 404);
    }

    const current = mapUserRow(existingRows[0]);
    const nextFullName =
      typeof body.fullName === 'string' && body.fullName.trim()
        ? body.fullName.trim()
        : current.fullName;
    const nextRole =
      !isSelf && (body.role === 'admin' || body.role === 'teacher') ? body.role : current.role;
    const nextAssigned =
      nextRole === 'admin'
        ? ['*']
        : Array.isArray(body.assignedClasses)
          ? body.assignedClasses.map((c) => c.trim()).filter(Boolean)
          : current.assignedClasses;
    const nextActive =
      !isSelf && typeof body.isActive === 'boolean' ? body.isActive : current.isActive;

    if (body.newPassword && body.newPassword.length < 6) {
      return jsonResponse({ error: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។' }, 400);
    }

    const updated = body.newPassword
      ? ((await sql`
          UPDATE tis_users
          SET full_name = ${nextFullName},
              role = ${nextRole},
              assigned_classes = ${JSON.stringify(nextAssigned)}::jsonb,
              is_active = ${nextActive},
              password_hash = ${hashPassword(body.newPassword)},
              updated_at = NOW()
          WHERE id = ${targetId}
          RETURNING id, username, full_name, role, assigned_classes, is_active, created_at
        `) as Array<Record<string, unknown>>)
      : ((await sql`
          UPDATE tis_users
          SET full_name = ${nextFullName},
              role = ${nextRole},
              assigned_classes = ${JSON.stringify(nextAssigned)}::jsonb,
              is_active = ${nextActive},
              updated_at = NOW()
          WHERE id = ${targetId}
          RETURNING id, username, full_name, role, assigned_classes, is_active, created_at
        `) as Array<Record<string, unknown>>);

    return jsonResponse({ user: mapUserRow(updated[0]) });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to update user.' },
      500
    );
  }
}

export async function DELETE(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const actor = await getSessionUser(request);
  if (!actor) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);
  if (actor.role !== 'admin') {
    return jsonResponse({ error: 'មានតែ Admin ប៉ុណ្ណោះដែលអាចលុបគណនីបាន។' }, 403);
  }

  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  if (!id) return jsonResponse({ error: 'Missing user id.' }, 400);
  if (id === actor.id) {
    return jsonResponse({ error: 'មិនអាចលុបគណនី Admin ដែលកំពុងប្រើផ្ទាល់បានទេ។' }, 400);
  }

  try {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM tis_users WHERE id = ${id}`;
    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to delete user.' },
      500
    );
  }
}
