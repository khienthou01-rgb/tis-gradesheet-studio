import type { GradeSheet } from '../types/gradebook';

export interface CloudUser {
  id: string;
  username: string;
  fullName: string;
  role: 'admin' | 'teacher';
  assignedClasses: string[];
  isActive: boolean;
  createdAt?: string;
}

export interface AuthStatusResponse {
  cloudEnabled: boolean;
  needsSetup: boolean;
  user: CloudUser | null;
  error?: string;
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(res.ok ? 'Invalid JSON response' : `HTTP ${res.status}`);
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : `សំណើបរាជ័យ (HTTP ${res.status})`
    );
  }
  return data as T;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  try {
    return await apiRequest<AuthStatusResponse>('/api/auth');
  } catch {
    return { cloudEnabled: false, needsSetup: false, user: null };
  }
}

export async function setupFirstAdmin(payload: {
  username: string;
  fullName: string;
  password: string;
}): Promise<{ user: CloudUser }> {
  return apiRequest<{ user: CloudUser }>('/api/auth?action=setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginCloud(payload: {
  username: string;
  password: string;
}): Promise<{ user: CloudUser }> {
  return apiRequest<{ user: CloudUser }>('/api/auth?action=login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function logoutCloud(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth?action=logout', { method: 'POST' });
}

export async function fetchCloudSheets(): Promise<GradeSheet[]> {
  const data = await apiRequest<{ sheets: GradeSheet[] }>('/api/sheets');
  return Array.isArray(data.sheets) ? data.sheets : [];
}

export async function saveCloudSheet(sheet: GradeSheet): Promise<{ updatedAt: string }> {
  return apiRequest<{ ok: boolean; updatedAt: string }>('/api/sheets', {
    method: 'PUT',
    body: JSON.stringify({ sheet }),
  });
}

export async function bulkPushCloudSheets(
  sheets: GradeSheet[],
  replaceAll = false
): Promise<{ saved: number }> {
  return apiRequest<{ ok: boolean; saved: number }>('/api/sheets', {
    method: 'POST',
    body: JSON.stringify({ sheets, replaceAll }),
  });
}

export async function deleteCloudSheet(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/sheets?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchCloudUsers(): Promise<CloudUser[]> {
  const data = await apiRequest<{ users: CloudUser[] }>('/api/users');
  return Array.isArray(data.users) ? data.users : [];
}

export async function createCloudUser(payload: {
  username: string;
  fullName: string;
  password: string;
  role: 'admin' | 'teacher';
  assignedClasses: string[];
}): Promise<CloudUser> {
  const data = await apiRequest<{ user: CloudUser }>('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function updateCloudUser(payload: {
  id: string;
  fullName?: string;
  role?: 'admin' | 'teacher';
  assignedClasses?: string[];
  isActive?: boolean;
  newPassword?: string;
}): Promise<CloudUser> {
  const data = await apiRequest<{ user: CloudUser }>('/api/users', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return data.user;
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/users', {
    method: 'PATCH',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function deleteCloudUser(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/users?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface AppReleasePayload {
  version: string;
  releaseNotes: string;
  forceUpdate: boolean;
  androidApkUrl: string;
  iosIpaUrl: string;
  updatedBy?: string;
  updatedAt?: string;
}

export async function fetchAppRelease(): Promise<AppReleasePayload> {
  const data = await apiRequest<{ release: AppReleasePayload }>('/api/version');
  return data.release;
}

export async function publishAppRelease(
  payload: AppReleasePayload
): Promise<AppReleasePayload> {
  const data = await apiRequest<{ release: AppReleasePayload }>('/api/version', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.release;
}
