import React, { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, Rocket, ShieldAlert, Smartphone, Sparkles, X } from 'lucide-react';

export interface AppReleaseInfo {
  version: string;
  releaseNotes: string;
  forceUpdate: boolean;
  androidApkUrl: string;
  iosIpaUrl: string;
  updatedBy?: string;
  updatedAt?: string;
}

const SEEN_VERSION_KEY = 'tis_seen_release_version';
const SEEN_BUILD_KEY = 'tis_seen_build_id';
const CURRENT_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.0.0';
const CURRENT_BUILD = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => Number(n) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => Number(n) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export const UpdatePromptModal: React.FC = () => {
  const [pendingRelease, setPendingRelease] = useState<AppReleaseInfo | null>(null);
  const [newBuildDetected, setNewBuildDetected] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const checkForUpdates = useCallback(async () => {
    try {
      const cacheBust = `t=${Date.now()}`;

      // 1. Check live static build manifest (/version.json) for automatic Vercel deploy updates
      let remoteBuildId: string | null = null;
      let remoteManifestVersion: string | null = null;
      try {
        const vRes = await fetch(`/version.json?${cacheBust}`, { cache: 'no-store' });
        if (vRes.ok) {
          const vJson = (await vRes.json()) as { version?: string; buildId?: string };
          remoteBuildId = vJson.buildId || null;
          remoteManifestVersion = vJson.version || null;
        }
      } catch {
        // ignore in local dev where dist/version.json isn't served
      }

      // 2. Check Cloud Release Manager (/api/version) for Admin-published updates & notes
      let cloudRelease: AppReleaseInfo | null = null;
      try {
        const apiRes = await fetch(`/api/version?${cacheBust}`, { cache: 'no-store' });
        if (apiRes.ok) {
          const apiJson = (await apiRes.json()) as { release?: AppReleaseInfo };
          if (apiJson.release) cloudRelease = apiJson.release;
        }
      } catch {
        // ignore if offline
      }

      const seenReleaseKey = localStorage.getItem(SEEN_VERSION_KEY) || CURRENT_VERSION;
      const seenBuild = localStorage.getItem(SEEN_BUILD_KEY) || CURRENT_BUILD;

      const hasNewDeployBuild =
        Boolean(remoteBuildId) &&
        CURRENT_BUILD !== 'dev' &&
        remoteBuildId !== CURRENT_BUILD &&
        remoteBuildId !== seenBuild;

      const hasNewAdminRelease =
        Boolean(cloudRelease) &&
        compareSemver(cloudRelease!.version, seenReleaseKey) > 0;

      if (hasNewAdminRelease && cloudRelease) {
        setPendingRelease(cloudRelease);
        setNewBuildDetected(remoteBuildId);
      } else if (hasNewDeployBuild) {
        setNewBuildDetected(remoteBuildId);
        setPendingRelease({
          version: remoteManifestVersion || cloudRelease?.version || CURRENT_VERSION,
          releaseNotes:
            cloudRelease?.releaseNotes ||
            '• ប្រព័ន្ធត្រូវបានអាប់ដេតមុខងារថ្មី និងកែលម្អល្បឿនដំណើរការ!\n• សូមចុច «អាប់ដេតឥឡូវនេះ» ដើម្បីប្រើប្រាស់កំណែថ្មីបំផុត។',
          forceUpdate: Boolean(cloudRelease?.forceUpdate),
          androidApkUrl: cloudRelease?.androidApkUrl || '',
          iosIpaUrl: cloudRelease?.iosIpaUrl || '',
          updatedAt: cloudRelease?.updatedAt,
        });
      }
    } catch {
      // silent background check
    }
  }, []);

  useEffect(() => {
    // Check immediately on mount, every 4 minutes, and whenever teacher returns to the app!
    const initialTimer = window.setTimeout(() => {
      void checkForUpdates();
    }, 1500);

    const interval = window.setInterval(() => {
      void checkForUpdates();
    }, 4 * 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates();
      }
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
    };
  }, [checkForUpdates]);

  if (!pendingRelease) return null;

  const handleUpdateNow = async () => {
    setUpdating(true);
    try {
      localStorage.setItem(SEEN_VERSION_KEY, pendingRelease.version);
      if (newBuildDetected) {
        localStorage.setItem(SEEN_BUILD_KEY, newBuildDetected);
      }
      // Clear browser/WebView Cache Storage so the fresh code loads 100% cleanly
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          regs.map(async (r) => {
            await r.update().catch(() => {});
            if (r.waiting) {
              r.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          })
        );
      }
    } catch {
      // continue reload
    }
    const url = new URL(window.location.href);
    url.searchParams.set('v', pendingRelease.version);
    url.searchParams.set('_r', String(Date.now()));
    window.location.replace(url.toString());
  };

  const handleLater = () => {
    if (pendingRelease.forceUpdate) return;
    setPendingRelease(null);
  };

  const notesLines = pendingRelease.releaseNotes
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div
      className="no-print fixed inset-0 z-[100] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 font-khmer"
      role="dialog"
      aria-modal="true"
      aria-label="ការជូនដំណឹងអាប់ដេតកម្មវិធី"
    >
      <div className="w-full max-w-sm bg-white rounded-[28px] shadow-2xl border border-pink-200/60 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Celebratory Header (Telegram / Facebook App Update Aesthetic) */}
        <div className="relative px-6 pt-7 pb-5 text-center bg-gradient-to-br from-[#3A0B2E] via-[#531242] to-[#8E145A] text-white">
          {!pendingRelease.forceUpdate && (
            <button
              type="button"
              onClick={handleLater}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              aria-label="បិទ"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="relative w-16 h-16 mx-auto">
            <div className="w-16 h-16 rounded-full bg-white p-1 shadow-lg ring-4 ring-pink-300/30 flex items-center justify-center">
              <img
                src="/tis-logo.png"
                alt="TIS Logo"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <span className="absolute -right-1 -bottom-1 w-7 h-7 rounded-full bg-[#F5C04A] text-[#3A0B2E] flex items-center justify-center shadow-md">
              <Rocket className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="mt-3 inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-white/15 text-[#F5C04A] text-[11px] font-bold">
            <Sparkles className="w-3 h-3" />
            មានកំណែថ្មី (New Update)
          </div>
          <h2 className="text-lg font-extrabold mt-1">
            សូមអាប់ដេតកម្មវិធី TIS GradeSheet!
          </h2>
          <div className="text-xs text-pink-200 mt-0.5 tabular-nums">
            កំណែបច្ចុប្បន្ន v{CURRENT_VERSION} ➔{' '}
            <strong className="text-white">v{pendingRelease.version}</strong>
          </div>
        </div>

        {/* Release Notes Body */}
        <div className="p-5 space-y-4">
          {pendingRelease.forceUpdate && (
            <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>កំណែនេះជាកំណែសំខាន់ — សូមចុចអាប់ដេតដើម្បីបន្តប្រើប្រាស់!</span>
            </div>
          )}

          <div className="bg-[#F7F7FA] rounded-2xl p-3.5 border border-slate-200/80 space-y-1.5">
            <div className="text-[11px] font-extrabold text-[#3A0B2E] uppercase tracking-wide">
              អ្វីដែលថ្មីក្នុងកំណែ v{pendingRelease.version}៖
            </div>
            <div className="space-y-1 text-xs text-slate-700 leading-relaxed">
              {notesLines.map((line, idx) => (
                <div key={idx}>{line}</div>
              ))}
            </div>
          </div>

          {/* Primary Action Button */}
          <button
            type="button"
            disabled={updating}
            onClick={() => void handleUpdateNow()}
            className="w-full py-3 rounded-2xl bg-[#E5007E] hover:bg-[#c8006e] active:scale-[0.99] disabled:opacity-60 text-white text-sm font-extrabold shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${updating ? 'animate-spin' : ''}`} />
            {updating ? 'កំពុងអាប់ដេតកម្មវិធី...' : 'អាប់ដេតឥឡូវនេះ (Update Now)'}
          </button>

          {/* Optional Native APK / IPA Direct Download Buttons if Admin Attached Links */}
          {(pendingRelease.androidApkUrl || pendingRelease.iosIpaUrl) && (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              {pendingRelease.androidApkUrl && (
                <a
                  href={pendingRelease.androidApkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Android (.APK)
                </a>
              )}
              {pendingRelease.iosIpaUrl && (
                <a
                  href={pendingRelease.iosIpaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-[11px] font-bold"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  iPhone (.IPA)
                </a>
              )}
            </div>
          )}

          {!pendingRelease.forceUpdate && (
            <button
              type="button"
              onClick={handleLater}
              className="w-full py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
            >
              ពេលក្រោយ (Later)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
