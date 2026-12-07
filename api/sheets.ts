import {
  canUserAccessClass,
  ensureSchema,
  getSessionUser,
  getSql,
  isCloudConfigured,
  normalizeBaseClass,
} from './_lib/db.js';
import { jsonResponse } from './_lib/security.js';

interface SheetPayload {
  id: string;
  tabName?: string;
  gradeLevel?: string;
  program?: string;
  examType?: string;
  month?: string;
  year?: string;
  isLocked?: boolean;
  updatedAt?: string;
  [key: string]: unknown;
}

export async function GET(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const user = await getSessionUser(request);
  if (!user) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT id, base_class, data, updated_by, updated_at
      FROM tis_sheets
      ORDER BY base_class ASC, year ASC, updated_at ASC
    `) as Array<{
      id: string;
      base_class: string;
      data: SheetPayload;
      updated_by: string | null;
      updated_at: string;
    }>;

    const visible = rows
      .filter((r) => canUserAccessClass(user, r.base_class))
      .map((r) => ({
        ...r.data,
        id: r.id,
        updatedBy: r.updated_by || undefined,
      }));

    return jsonResponse({ sheets: visible });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to fetch sheets.' },
      500
    );
  }
}

export async function PUT(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const user = await getSessionUser(request);
  if (!user) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);

  try {
    await ensureSchema();
    const sql = getSql();
    const body = (await request.json()) as { sheet?: SheetPayload };
    const sheet = body.sheet;
    if (!sheet || typeof sheet.id !== 'string' || !sheet.id.trim()) {
      return jsonResponse({ error: 'Invalid sheet payload.' }, 400);
    }

    const baseClass = normalizeBaseClass(
      String(sheet.tabName || ''),
      String(sheet.gradeLevel || '')
    );

    if (!canUserAccessClass(user, baseClass)) {
      return jsonResponse({ error: `អ្នកគ្មានសិទ្ធិកែតារាងថ្នាក់ «${baseClass}» ទេ។` }, 403);
    }

    // Check if sheet is already locked by Admin on the server
    const existing = (await sql`
      SELECT is_locked, base_class FROM tis_sheets WHERE id = ${sheet.id} LIMIT 1
    `) as Array<{ is_locked: boolean; base_class: string }>;

    if (existing[0]) {
      if (!canUserAccessClass(user, existing[0].base_class)) {
        return jsonResponse({ error: 'អ្នកគ្មានសិទ្ធិកែតារាងនេះទេ។' }, 403);
      }
      if (existing[0].is_locked && user.role !== 'admin') {
        return jsonResponse(
          { error: 'តារាងខែនេះត្រូវបាន Admin ចាក់សោហើយ! មិនអាចកែប្រែបានទេ។' },
          403
        );
      }
    }

    // Teachers cannot toggle isLocked off/on on an existing admin-locked sheet
    const nextLocked = user.role === 'admin' ? Boolean(sheet.isLocked) : Boolean(existing[0]?.is_locked);
    const sanitizedSheet = {
      ...sheet,
      isLocked: nextLocked,
      updatedBy: user.fullName,
      updatedAt: new Date().toISOString(),
    };

    await sql`
      INSERT INTO tis_sheets (id, base_class, program, exam_type, month, year, is_locked, data, updated_by, updated_at)
      VALUES (
        ${sheet.id},
        ${baseClass},
        ${String(sheet.program || 'English')},
        ${String(sheet.examType || 'ប្រចាំខែ')},
        ${String(sheet.month || 'តុលា')},
        ${String(sheet.year || '2026')},
        ${nextLocked},
        ${JSON.stringify(sanitizedSheet)}::jsonb,
        ${user.fullName},
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        base_class = EXCLUDED.base_class,
        program = EXCLUDED.program,
        exam_type = EXCLUDED.exam_type,
        month = EXCLUDED.month,
        year = EXCLUDED.year,
        is_locked = EXCLUDED.is_locked,
        data = EXCLUDED.data,
        updated_by = EXCLUDED.updated_by,
        updated_at = NOW()
    `;

    return jsonResponse({ ok: true, updatedAt: sanitizedSheet.updatedAt });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to save sheet.' },
      500
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const user = await getSessionUser(request);
  if (!user) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);

  try {
    await ensureSchema();
    const sql = getSql();
    const body = (await request.json()) as {
      sheets?: SheetPayload[];
      replaceAll?: boolean;
    };
    const list = Array.isArray(body.sheets) ? body.sheets : [];
    if (list.length === 0) {
      return jsonResponse({ error: 'No sheets provided.' }, 400);
    }

    if (body.replaceAll && user.role !== 'admin') {
      return jsonResponse({ error: 'មានតែ Admin ប៉ុណ្ណោះដែលអាចជំនួសទិន្នន័យទាំងអស់បាន។' }, 403);
    }

    if (body.replaceAll && user.role === 'admin') {
      await sql`DELETE FROM tis_sheets`;
    }

    let saved = 0;
    for (const sheet of list) {
      if (!sheet || typeof sheet.id !== 'string' || !sheet.id.trim()) continue;
      const baseClass = normalizeBaseClass(
        String(sheet.tabName || ''),
        String(sheet.gradeLevel || '')
      );
      if (!canUserAccessClass(user, baseClass)) continue;

      const sanitizedSheet = {
        ...sheet,
        updatedBy: user.fullName,
        updatedAt: new Date().toISOString(),
      };
      await sql`
        INSERT INTO tis_sheets (id, base_class, program, exam_type, month, year, is_locked, data, updated_by, updated_at)
        VALUES (
          ${sheet.id},
          ${baseClass},
          ${String(sheet.program || 'English')},
          ${String(sheet.examType || 'ប្រចាំខែ')},
          ${String(sheet.month || 'តុលា')},
          ${String(sheet.year || '2026')},
          ${Boolean(sheet.isLocked)},
          ${JSON.stringify(sanitizedSheet)}::jsonb,
          ${user.fullName},
          NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          base_class = EXCLUDED.base_class,
          program = EXCLUDED.program,
          exam_type = EXCLUDED.exam_type,
          month = EXCLUDED.month,
          year = EXCLUDED.year,
          is_locked = EXCLUDED.is_locked,
          data = EXCLUDED.data,
          updated_by = EXCLUDED.updated_by,
          updated_at = NOW()
      `;
      saved += 1;
    }

    return jsonResponse({ ok: true, saved });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Bulk sync failed.' },
      500
    );
  }
}

export async function DELETE(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const user = await getSessionUser(request);
  if (!user) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);

  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  if (!id) return jsonResponse({ error: 'Missing sheet id.' }, 400);

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT base_class, is_locked FROM tis_sheets WHERE id = ${id} LIMIT 1
    `) as Array<{ base_class: string; is_locked: boolean }>;

    if (!rows[0]) return jsonResponse({ ok: true });
    if (!canUserAccessClass(user, rows[0].base_class)) {
      return jsonResponse({ error: 'អ្នកគ្មានសិទ្ធិលុបតារាងនេះទេ។' }, 403);
    }
    if (rows[0].is_locked && user.role !== 'admin') {
      return jsonResponse({ error: 'មិនអាចលុបតារាងដែលបានចាក់សោបានទេ។' }, 403);
    }

    await sql`DELETE FROM tis_sheets WHERE id = ${id}`;
    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to delete sheet.' },
      500
    );
  }
}
