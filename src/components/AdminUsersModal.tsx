import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Plus,
  RefreshCw,
  Rocket,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  changeOwnPassword,
  createCloudUser,
  deleteCloudUser,
  fetchAppRelease,
  fetchCloudUsers,
  publishAppRelease,
  updateCloudUser,
  type AppReleasePayload,
  type CloudUser,
} from '../utils/cloudApi';

interface AdminUsersModalProps {
  currentUser: CloudUser;
  allClassNames: string[];
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const AdminUsersModal: React.FC<AdminUsersModalProps> = ({
  currentUser,
  allClassNames,
  onClose,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'release'>('users');
  const [users, setUsers] = useState<CloudUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // App Release Broadcast State (Telegram/Facebook-style Update Popup controller)
  const [relVersion, setRelVersion] = useState('2.0.0');
  const [relNotes, setRelNotes] = useState('');
  const [relForce, setRelForce] = useState(false);
  const [relApkUrl, setRelApkUrl] = useState('');
  const [relIpaUrl, setRelIpaUrl] = useState('');
  const [relSaving, setRelSaving] = useState(false);

  // Create form
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'teacher' | 'admin'>('teacher');
  const [allAccess, setAllAccess] = useState(false);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Edit user state
  const [editingUser, setEditingUser] = useState<CloudUser | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editAllAccess, setEditAllAccess] = useState(false);
  const [editClasses, setEditClasses] = useState<string[]>([]);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchCloudUsers();
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចទាញបញ្ជីគណនីបានទេ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
    void fetchAppRelease()
      .then((rel: AppReleasePayload) => {
        setRelVersion(rel.version || '2.0.0');
        setRelNotes(rel.releaseNotes || '');
        setRelForce(Boolean(rel.forceUpdate));
        setRelApkUrl(rel.androidApkUrl || '');
        setRelIpaUrl(rel.iosIpaUrl || '');
      })
      .catch(() => {});
  }, []);

  const handlePublishRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRelSaving(true);
    try {
      const saved = await publishAppRelease({
        version: relVersion,
        releaseNotes: relNotes,
        forceUpdate: relForce,
        androidApkUrl: relApkUrl,
        iosIpaUrl: relIpaUrl,
      });
      setRelVersion(saved.version);
      onNotify(
        `បានប្រកាសកំណែថ្មី v${saved.version} — ទូរស័ព្ទគ្រូទាំងអស់នឹងលោតជូនដំណឹង Update ស្វ័យប្រវត្តិ!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចប្រកាស Update បានទេ');
    } finally {
      setRelSaving(false);
    }
  };

  const toggleClass = (cls: string, list: string[], setter: (v: string[]) => void) => {
    if (list.includes(cls)) {
      setter(list.filter((c) => c !== cls));
    } else {
      setter([...list, cls]);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const assigned = role === 'admin' || allAccess ? ['*'] : selectedClasses;
      const created = await createCloudUser({
        username,
        fullName,
        password,
        role,
        assignedClasses: assigned,
      });
      setUsers((prev) => [...prev, created]);
      setUsername('');
      setFullName('');
      setPassword('');
      setSelectedClasses([]);
      setAllAccess(false);
      onNotify(`បានបង្កើតគណនី «${created.username}» រួចរាល់!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចបង្កើតគណនីបានទេ');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (u: CloudUser) => {
    setEditingUser(u);
    setEditFullName(u.fullName);
    setEditPassword('');
    const hasAll = u.role === 'admin' || u.assignedClasses.includes('*');
    setEditAllAccess(hasAll);
    setEditClasses(hasAll ? [] : u.assignedClasses);
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;
    setError(null);
    try {
      const updated = await updateCloudUser({
        id: editingUser.id,
        fullName: editFullName,
        assignedClasses:
          editingUser.role === 'admin' || editAllAccess ? ['*'] : editClasses,
        newPassword: editPassword.trim() || undefined,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setEditingUser(null);
      onNotify(`បានកែសម្រួលគណនី «${updated.username}» រួចរាល់!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចរក្សាទុកការកែប្រែបានទេ');
    }
  };

  const handleToggleActive = async (u: CloudUser) => {
    try {
      const updated = await updateCloudUser({ id: u.id, isActive: !u.isActive });
      setUsers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      onNotify(
        updated.isActive
          ? `បានបើកដំណើរការគណនី «${updated.username}»`
          : `បានផ្អាកគណនី «${updated.username}»`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDelete = async (u: CloudUser) => {
    if (!window.confirm(`តើអ្នកប្រាកដថាចង់លុបគណនី «${u.fullName} (${u.username})» មែនទេ?`)) {
      return;
    }
    try {
      await deleteCloudUser(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      onNotify(`បានលុបគណនី «${u.username}» រួចរាល់!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 font-khmer">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#3A0B2E] to-[#6B1551] text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Users className="w-4 h-4 text-[#F5C04A]" />
              គ្រប់គ្រងគណនីគ្រូបង្រៀន និងសិទ្ធិថ្នាក់ (Cloud Admin)
            </h2>
            <p className="text-xs text-pink-200">
              បង្កើតគណនីឱ្យគ្រូម្នាក់ៗ កំណត់ថ្នាក់ដែលគ្រូអាចបញ្ចូលពិន្ទុបាន និង Reset Password
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Admin Tabs: Teachers vs App Update Broadcast */}
        <div className="px-5 pt-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              activeTab === 'users'
                ? 'border-[#E5007E] text-[#3A0B2E]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            គណនីគ្រូបង្រៀន ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('release')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              activeTab === 'release'
                ? 'border-[#E5007E] text-[#3A0B2E]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Rocket className="w-3.5 h-3.5 text-[#E5007E]" />
            ប្រកាស Update App (Android / iPhone)
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {activeTab === 'release' ? (
            <form onSubmit={handlePublishRelease} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-pink-50/70 border border-pink-200 text-xs text-[#3A0B2E] leading-relaxed">
                <div className="font-extrabold flex items-center gap-1.5 mb-1">
                  <Rocket className="w-4 h-4 text-[#E5007E]" />
                  ប្រព័ន្ធផ្សាយដំណឹង Update ស្វ័យប្រវត្តិ (ដូច Telegram / Facebook)
                </div>
                ពេលអ្នកដំឡើងលេខជំនាន់ថ្មី (ឧ. <code>2.0.0 ➔ 2.1.0</code>) រួចចុចប៊ូតុងខាងក្រោម គ្រប់ទូរស័ព្ទគ្រូ (ទាំង Android .APK, iPhone .IPA និង Web/PWA) នឹងលោតផ្ទាំងជូនដំណឹង <strong>«មានកំណែថ្មី — សូមអាប់ដេតឥឡូវនេះ»</strong> ដោយស្វ័យប្រវត្តិ!
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    លេខជំនាន់ថ្មី (Version ឧ. 2.1.0)
                  </label>
                  <input
                    type="text"
                    required
                    value={relVersion}
                    onChange={(e) => setRelVersion(e.target.value)}
                    placeholder="ឧ. 2.1.0"
                    className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-slate-300 focus:outline-none focus:border-[#E5007E]"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-950 cursor-pointer w-full">
                    <input
                      type="checkbox"
                      checked={relForce}
                      onChange={(e) => setRelForce(e.target.checked)}
                      className="accent-[#E5007E]"
                    />
                    បង្ខំឱ្យអាប់ដេតភ្លាម (Force Update — លាក់ប៊ូតុង «ពេលក្រោយ»)
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  អ្វីដែលថ្មីក្នុងកំណែនេះ (Release Notes — បង្ហាញលើផ្ទាំងជូនដំណឹងគ្រូ)
                </label>
                <textarea
                  rows={4}
                  value={relNotes}
                  onChange={(e) => setRelNotes(e.target.value)}
                  placeholder="• កែលម្អទម្រង់ទូរស័ព្ទថ្មី&#10;• បន្ថែមប័ណ្ណសរសើរ..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#E5007E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    តំណទាញយក Android (.apk) — ស្រេចចិត្ត
                  </label>
                  <input
                    type="url"
                    value={relApkUrl}
                    onChange={(e) => setRelApkUrl(e.target.value)}
                    placeholder="https://github.com/.../TIS-GradeSheet.apk"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#E5007E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    តំណទាញយក iPhone (.ipa) — ស្រេចចិត្ត
                  </label>
                  <input
                    type="url"
                    value={relIpaUrl}
                    onChange={(e) => setRelIpaUrl(e.target.value)}
                    placeholder="https://github.com/.../TIS-GradeSheet.ipa"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#E5007E]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={relSaving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5007E] hover:bg-[#c8006e] disabled:opacity-50 text-white text-xs font-extrabold shadow-md shadow-pink-500/20 cursor-pointer"
                >
                  <Rocket className="w-4 h-4" />
                  {relSaving ? 'កំពុងផ្សាយ...' : 'ផ្សាយដំណឹង Update ទៅគ្រូទាំងអស់'}
                </button>
              </div>
            </form>
          ) : (
            <>

          {/* Create New Teacher Form */}
          <form
            onSubmit={handleCreate}
            className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3"
          >
            <div className="text-xs font-bold text-[#3A0B2E] flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-[#E5007E]" />
              បង្កើតគណនីគ្រូថ្មី
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                  ឈ្មោះគណនី (Username)
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ឧ. teacher.g1"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#E5007E]"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                  ឈ្មោះពេញគ្រូ
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="ឧ. អ្នកគ្រូ សុខា"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#E5007E]"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                  ពាក្យសម្ងាត់ (≥ ៦ ខ្ទង់)
                </label>
                <input
                  type="text"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="ឧ. tis2026"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#E5007E]"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                  តួនាទី (Role)
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'teacher' | 'admin')}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#E5007E]"
                >
                  <option value="teacher">គ្រូបង្រៀន (Teacher)</option>
                  <option value="admin">អ្នកគ្រប់គ្រង (Admin / IT)</option>
                </select>
              </div>
            </div>

            {role === 'teacher' && (
              <div className="pt-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-600">សិទ្ធិគ្រប់គ្រងថ្នាក់៖</span>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 cursor-pointer font-semibold text-[#3A0B2E]">
                    <input
                      type="checkbox"
                      checked={allAccess}
                      onChange={(e) => setAllAccess(e.target.checked)}
                      className="accent-[#E5007E]"
                    />
                    គ្រប់ថ្នាក់ទាំងអស់ (*)
                  </label>
                  {!allAccess &&
                    allClassNames.map((cls) => (
                      <label
                        key={cls}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border cursor-pointer text-[11px] font-semibold ${
                          selectedClasses.includes(cls)
                            ? 'bg-pink-50 border-[#E5007E] text-[#3A0B2E]'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedClasses.includes(cls)}
                          onChange={() => toggleClass(cls, selectedClasses, setSelectedClasses)}
                          className="accent-[#E5007E]"
                        />
                        {cls}
                      </label>
                    ))}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#E5007E] hover:bg-[#c8006e] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {submitting ? 'កំពុងបង្កើត...' : 'បង្កើតគណនី'}
              </button>
            </div>
          </form>

          {/* Users List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                បញ្ជីគណនីសរុប ({users.length})
              </span>
              <button
                type="button"
                onClick={() => void loadUsers()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#E5007E] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                ផ្ទុកឡើងវិញ
              </button>
            </div>

            {loading ? (
              <div className="text-center py-8 text-xs text-slate-400">កំពុងទាញទិន្នន័យ...</div>
            ) : (
              <div className="space-y-2">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 ${
                      u.isActive ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">{u.fullName}</span>
                        <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          @{u.username}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                            u.role === 'admin'
                              ? 'bg-[#3A0B2E] text-white'
                              : 'bg-pink-50 text-[#E5007E] border border-pink-200'
                          }`}
                        >
                          {u.role === 'admin' ? (
                            <>
                              <Shield className="w-2.5 h-2.5" /> Admin
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-2.5 h-2.5" /> គ្រូបង្រៀន
                            </>
                          )}
                        </span>
                        {!u.isActive && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                            បានផ្អាក
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        ថ្នាក់ដែលមានសិទ្ធិ៖{' '}
                        <strong className="text-slate-700">
                          {u.role === 'admin' || u.assignedClasses.includes('*')
                            ? 'គ្រប់ថ្នាក់ទាំងអស់'
                            : u.assignedClasses.length > 0
                              ? u.assignedClasses.join(', ')
                              : 'មិនទាន់កំណត់ថ្នាក់'}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-pink-50 text-slate-700 hover:text-[#3A0B2E] text-[11px] font-semibold cursor-pointer"
                      >
                        កែសិទ្ធិ / Reset Pass
                      </button>
                      {u.id !== currentUser.id && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(u)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-amber-50 text-slate-600 text-[11px] font-semibold cursor-pointer"
                          >
                            {u.isActive ? 'ផ្អាក' : 'បើកវិញ'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(u)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="លុបគណនី"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Inline Edit Sub-Panel */}
          {editingUser && (
            <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-amber-950">
                  កែសម្រួលគណនី៖ {editingUser.fullName} (@{editingUser.username})
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                    ឈ្មោះពេញ
                  </label>
                  <input
                    type="text"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-amber-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-600 mb-0.5">
                    ពាក្យសម្ងាត់ថ្មី (ទុកទទេ = រក្សាដដែល)
                  </label>
                  <input
                    type="text"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="វាយពាក្យសម្ងាត់ថ្មីបើចង់ Reset..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-amber-300 bg-white"
                  />
                </div>
              </div>

              {editingUser.role === 'teacher' && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700">សិទ្ធិថ្នាក់៖</span>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-amber-300 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={editAllAccess}
                      onChange={(e) => setEditAllAccess(e.target.checked)}
                      className="accent-[#E5007E]"
                    />
                    គ្រប់ថ្នាក់ (*)
                  </label>
                  {!editAllAccess &&
                    allClassNames.map((cls) => (
                      <label
                        key={cls}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 cursor-pointer text-[11px] font-semibold"
                      >
                        <input
                          type="checkbox"
                          checked={editClasses.includes(cls)}
                          onChange={() => toggleClass(cls, editClasses, setEditClasses)}
                          className="accent-[#E5007E]"
                        />
                        {cls}
                      </label>
                    ))}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white cursor-pointer"
                >
                  បោះបង់
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveEdit()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#3A0B2E] hover:bg-[#24051C] text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  រក្សាទុកការកែប្រែ
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * Change Own Password Modal (For Any Logged-In User)
 * ==========================================================================*/
export const ChangePasswordModal: React.FC<{
  onClose: () => void;
  onSuccess: (msg: string) => void;
}> = ({ onClose, onSuccess }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។');
      return;
    }
    if (newPassword !== confirm) {
      setError('ពាក្យសម្ងាត់បញ្ជាក់មិនត្រូវគ្នាទេ។');
      return;
    }
    setSaving(true);
    try {
      await changeOwnPassword(currentPassword, newPassword);
      onSuccess('បានប្តូរពាក្យសម្ងាត់ជោគជ័យ!');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចប្តូរពាក្យសម្ងាត់បានទេ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 font-khmer">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 bg-[#3A0B2E] text-white flex items-center justify-between">
          <span className="text-sm font-bold flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#F5C04A]" />
            ប្តូរពាក្យសម្ងាត់ផ្ទាល់ខ្លួន
          </span>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {error && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ពាក្យសម្ងាត់បច្ចុប្បន្ន
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ពាក្យសម្ងាត់ថ្មី (≥ ៦ តួអក្សរ)
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              បញ្ជាក់ពាក្យសម្ងាត់ថ្មី
            </label>
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-lg bg-[#E5007E] hover:bg-[#c8006e] text-white text-xs font-bold cursor-pointer"
            >
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុក'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
