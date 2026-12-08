import {
  ensureSchema,
  getSessionUser,
  getSql,
  isCloudConfigured,
} from './_lib/db.js';
import { jsonResponse } from './_lib/security.js';

export interface AppReleaseInfo {
  version: string;
  releaseNotes: string;
  forceUpdate: boolean;
  androidApkUrl: string;
  iosIpaUrl: string;
  updatedBy?: string;
  updatedAt?: string;
}

const DEFAULT_RELEASE: AppReleaseInfo = {
  version: '2.1.0',
  releaseNotes:
    '• កម្មវិធីទូរស័ព្ទផ្លូវការ Android (.APK) និង iPhone (.IPA)\n• ទម្រង់ទូរស័ព្ទថ្មី (Mobile App UI + ក្តារចុចលេខពិសេស)\n• ភ្ជាប់ Cloud Database + Login + ប័ណ្ណសរសើរស្តង់ដារសាលា TIS',
  forceUpdate: false,
  androidApkUrl:
    'https://github.com/khienthou01-rgb/tis-gradesheet-studio/releases/download/v2.1.0/TIS-GradeSheet_2.1.0.apk',
  iosIpaUrl:
    'https://github.com/khienthou01-rgb/tis-gradesheet-studio/releases/download/v2.1.0/TIS-GradeSheet_2.1.0.ipa',
};

export async function GET(): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ release: DEFAULT_RELEASE });
  }
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT version, release_notes, force_update, android_apk_url, ios_ipa_url, updated_by, updated_at
      FROM tis_app_release
      WHERE id = 'current'
      LIMIT 1
    `) as Array<Record<string, unknown>>;

    if (!rows[0]) {
      return jsonResponse({ release: DEFAULT_RELEASE });
    }
    const r = rows[0];
    return jsonResponse({
      release: {
        version: String(r.version || DEFAULT_RELEASE.version),
        releaseNotes: String(r.release_notes || ''),
        forceUpdate: Boolean(r.force_update),
        androidApkUrl: String(r.android_apk_url || ''),
        iosIpaUrl: String(r.ios_ipa_url || ''),
        updatedBy: r.updated_by ? String(r.updated_by) : undefined,
        updatedAt: r.updated_at ? String(r.updated_at) : undefined,
      },
    });
  } catch {
    return jsonResponse({ release: DEFAULT_RELEASE });
  }
}

export async function PUT(request: Request): Promise<Response> {
  if (!isCloudConfigured()) {
    return jsonResponse({ error: 'Cloud Database មិនទាន់បានតភ្ជាប់ទេ។' }, 503);
  }
  const actor = await getSessionUser(request);
  if (!actor) return jsonResponse({ error: 'សូមចូលប្រព័ន្ធជាមុនសិន។' }, 401);
  if (actor.role !== 'admin') {
    return jsonResponse({ error: 'មានតែ Admin ប៉ុណ្ណោះដែលអាចប្រកាស Update កម្មវិធីបាន។' }, 403);
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const body = (await request.json()) as Partial<AppReleaseInfo>;
    const version = (body.version || '').trim();
    if (!version) {
      return jsonResponse({ error: 'សូមបញ្ចូលលេខជំនាន់ថ្មី (ឧ. 2.1.0)។' }, 400);
    }

    const releaseNotes = (body.releaseNotes || '').trim();
    const forceUpdate = Boolean(body.forceUpdate);
    const androidApkUrl = (body.androidApkUrl || '').trim();
    const iosIpaUrl = (body.iosIpaUrl || '').trim();

    await sql`
      INSERT INTO tis_app_release (id, version, release_notes, force_update, android_apk_url, ios_ipa_url, updated_by, updated_at)
      VALUES ('current', ${version}, ${releaseNotes}, ${forceUpdate}, ${androidApkUrl}, ${iosIpaUrl}, ${actor.fullName}, NOW())
      ON CONFLICT (id) DO UPDATE SET
        version = EXCLUDED.version,
        release_notes = EXCLUDED.release_notes,
        force_update = EXCLUDED.force_update,
        android_apk_url = EXCLUDED.android_apk_url,
        ios_ipa_url = EXCLUDED.ios_ipa_url,
        updated_by = EXCLUDED.updated_by,
        updated_at = NOW()
    `;

    return jsonResponse({
      release: {
        version,
        releaseNotes,
        forceUpdate,
        androidApkUrl,
        iosIpaUrl,
        updatedBy: actor.fullName,
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Failed to publish release.' },
      500
    );
  }
}
