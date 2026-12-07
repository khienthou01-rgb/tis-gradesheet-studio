import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  PlusSquare,
  Rocket,
  Send,
  Share,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import type { PwaInstallState } from '../utils/usePwaInstall';

interface InstallAppModalProps {
  pwa: PwaInstallState;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

interface RemoteReleaseLinks {
  version?: string;
  androidApkUrl?: string;
  iosIpaUrl?: string;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({ pwa, onClose, onNotify }) => {
  const [platformTab, setPlatformTab] = useState<'android' | 'iphone'>(
    pwa.isIOS ? 'iphone' : 'android'
  );
  const [installing, setInstalling] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedTelegram, setCopiedTelegram] = useState(false);
  const [releaseLinks, setReleaseLinks] = useState<RemoteReleaseLinks>({});

  const installUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?install=1`
      : 'https://tis-gradesheet-studio.vercel.app/?install=1';

  useEffect(() => {
    let active = true;
    fetch('/api/version', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { release?: RemoteReleaseLinks } | null) => {
        if (active && data?.release) {
          setReleaseLinks(data.release);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleAndroidOneTap = async () => {
    setInstalling(true);
    const outcome = await pwa.triggerAndroidInstall();
    setInstalling(false);
    if (outcome === 'accepted') {
      onNotify?.('កំពុងដំឡើងកម្មវិធី TIS ពិន្ទុ លើទូរស័ព្ទ Android របស់អ្នក!');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopiedLink(true);
      onNotify?.('បានចម្លងតំណដំឡើង App សម្រាប់ផ្ញើជូនគ្រូៗរួចរាល់!');
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      onNotify?.('សូមចម្លងតំណពីរបារអាសយដ្ឋានខាងលើ');
    }
  };

  const handleCopyTelegramGuide = async () => {
    const msg = [
      '📲 កម្មវិធីបញ្ចូលពិន្ទុសិស្ស សាលាអន្តរជាតិ ធានស៊ីន (TIS GradeSheet App)',
      '✅ ដំឡើងឥតគិតថ្លៃ ១០០% លើទាំង Android និង iPhone (បើកពេញអេក្រង់ + អាប់ដេតស្វ័យប្រវត្តិ)',
      '',
      `🔗 ចុចតំណនេះដើម្បីដំឡើង App៖ ${installUrl}`,
      '',
      '📱 Android៖ បើកក្នុង Chrome ➔ ចុចប៊ូតុង «ដំឡើង App លើ Android» ក្នុង ១ ចុច!',
      '🍎 iPhone៖ បើកក្នុង Safari ➔ ចុច Share (⬆️) ➔ Add to Home Screen (ឬទាញយកឯកសារ .mobileconfig ក្នុងតំណនេះ)!',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(msg);
      setCopiedTelegram(true);
      onNotify?.('បានចម្លងសារណែនាំសម្រាប់ផ្ញើចូលក្រុម Telegram គ្រូបង្រៀនរួចរាល់!');
      setTimeout(() => setCopiedTelegram(false), 2400);
    } catch {
      onNotify?.('មិនអាចចម្លងស្វ័យប្រវត្តិបានទេ');
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[90] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-khmer"
      role="dialog"
      aria-modal="true"
      aria-label="ដំឡើងកម្មវិធី TIS GradeSheet លើទូរស័ព្ទ"
    >
      <div className="w-full max-w-lg max-h-[92vh] bg-white rounded-[28px] shadow-2xl border border-pink-200/60 flex flex-col overflow-hidden">
        {/* Top Hero Header */}
        <div className="relative px-5 pt-5 pb-4 bg-gradient-to-br from-[#3A0B2E] via-[#531242] to-[#8E145A] text-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
            aria-label="បិទ"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div className="w-14 h-14 rounded-2xl bg-white p-1.5 shadow-lg ring-2 ring-[#F5C04A]/70 shrink-0 flex items-center justify-center">
              <img
                src="/tis-logo.png"
                alt="TIS Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[10px] font-extrabold">
                <Sparkles className="w-3 h-3" />
                ឥតគិតថ្លៃ ១០០% • Android & iPhone
              </div>
              <h2 className="text-base sm:text-lg font-extrabold mt-1 leading-tight">
                ដំឡើងកម្មវិធី TIS ពិន្ទុ លើទូរស័ព្ទដៃ
              </h2>
              <p className="text-[11px] text-pink-200 mt-0.5">
                បើកពេញអេក្រង់ដូច App ពិត • មិនផុតកំណត់ • លោតជូនដំណឹង Update ស្វ័យប្រវត្តិ
              </p>
            </div>
          </div>

          {/* Platform Switcher Tabs */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 bg-black/25 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setPlatformTab('android')}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                platformTab === 'android'
                  ? 'bg-white text-[#3A0B2E] shadow-sm'
                  : 'text-pink-100 hover:bg-white/10'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Android (Samsung / Oppo...)
            </button>
            <button
              type="button"
              onClick={() => setPlatformTab('iphone')}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                platformTab === 'iphone'
                  ? 'bg-white text-[#3A0B2E] shadow-sm'
                  : 'text-pink-100 hover:bg-white/10'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              iPhone / iPad (iOS)
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
          {/* Already Installed Status */}
          {(pwa.isStandalone || pwa.justInstalled) && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="text-xs leading-relaxed">
                <strong>អ្នកបានដំឡើង App នេះលើទូរស័ព្ទរួចរាល់ហើយ!</strong> កម្មវិធីនឹងលោតជូនដំណឹង
                Update ដោយស្វ័យប្រវត្តិរៀងរាល់ពេលសាលាអាប់ដេតប្រព័ន្ធថ្មី។
              </div>
            </div>
          )}

          {/* In-App Browser Warning (Telegram / Facebook Messenger) */}
          {pwa.isInAppBrowser && !pwa.isStandalone && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <div className="font-extrabold">អ្នកកំពុងបើកក្នុង Telegram ឬ Messenger!</div>
                {pwa.isIOS ? (
                  <p className="mt-0.5">
                    សូមចុចរូប <strong>ត្រីវិស័យ Safari (🧭)</strong> នៅខាងក្រោមស្ដាំនៃអេក្រង់
                    ដើម្បីបើកក្នុង Safari ទើបអាចដំឡើង App លើ iPhone បានភ្លាមៗ។
                  </p>
                ) : (
                  <p className="mt-0.5">
                    សូមចុចសញ្ញា <strong>⋮ (ខាងលើស្ដាំ) ➔ Open in Chrome</strong> ដើម្បីដំឡើង App
                    លើ Android ក្នុង ១ ចុច!
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ==================== ANDROID TAB ==================== */}
          {platformTab === 'android' && (
            <div className="space-y-3">
              {/* 1-Tap Native WebAPK Install Button (when Chrome prompt is ready) */}
              {pwa.canPromptAndroid ? (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-emerald-900">
                      ✅ ទូរស័ព្ទ Android របស់អ្នករួចរាល់សម្រាប់ដំឡើងក្នុង ១ ចុច!
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                      WebAPK ឥតគិតថ្លៃ
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={installing}
                    onClick={() => void handleAndroidOneTap()}
                    className="w-full py-3.5 px-4 rounded-2xl bg-[#E5007E] hover:bg-[#c8006e] active:scale-[0.99] text-white text-sm font-extrabold shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {installing
                      ? 'កំពុងបើកផ្ទាំងដំឡើង...'
                      : 'ដំឡើង App លើ Android ឥឡូវនេះ (១ ចុច)'}
                  </button>
                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    Android នឹងបង្កើតជា <strong>App ពិតមាន Logo សាលា TIS</strong> នៅលើអេក្រង់ដើម
                    និងក្នុងបញ្ជី App Drawer ដោយមិនចាំបាច់បើក Unknown Sources ឡើយ។
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F7F7FA] border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-[#3A0B2E]">
                      របៀបដំឡើងលើ Android (២ ជំហាន • ឥតគិតថ្លៃ ១០០%)
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      ប្រើ Chrome
                    </span>
                  </div>
                  <ol className="space-y-2 text-xs text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#3A0B2E] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        បើកតំណនេះក្នុងកម្មវិធី <strong>Google Chrome</strong> លើទូរស័ព្ទ Android
                        របស់អ្នក ហើយចុចសញ្ញាចុច ៣ <strong>(⋮)</strong> នៅជ្រុងខាងលើស្ដាំ។
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#E5007E] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        ចុចពាក្យ <strong>«Install app»</strong> (ឬ{' '}
                        <strong>«Add to Home screen ➔ Install»</strong>) ➔ ចុច{' '}
                        <strong>Install</strong> ជាការស្រេច!
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              {/* Optional Direct .APK Download Link if Admin configured one */}
              {releaseLinks.androidApkUrl && (
                <a
                  href={releaseLinks.androidApkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition"
                >
                  <Download className="w-4 h-4" />
                  ទាញយកឯកសារ Android (.APK) ផ្ទាល់{' '}
                  {releaseLinks.version ? `(v${releaseLinks.version})` : ''}
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              )}
            </div>
          )}

          {/* ==================== IPHONE (iOS) TAB ==================== */}
          {platformTab === 'iphone' && (
            <div className="space-y-3">
              {/* Method 1: Apple Configuration Profile (.mobileconfig) — 100% Free Permanent App */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-50/90 to-purple-50/70 border border-pink-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#3A0B2E]">
                    វិធីទី ១៖ ទាញយកឯកសារដំឡើង iPhone (.mobileconfig)
                  </div>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#3A0B2E] text-[#F5C04A] shrink-0">
                    ឥតគិតថ្លៃ • មិនផុតកំណត់
                  </span>
                </div>

                <a
                  href="/api/ios-profile"
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#3A0B2E] hover:bg-[#531242] active:scale-[0.99] text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-900/20 flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4 text-[#F5C04A]" />
                  ទាញយកឯកសារដំឡើង App លើ iPhone (.mobileconfig)
                </a>

                <ol className="space-y-1.5 text-[11.5px] text-slate-700 pt-0.5">
                  <li className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#E5007E] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      បើកក្នុង <strong>Safari</strong> ➔ ចុចប៊ូតុងខាងលើ ➔ ចុច{' '}
                      <strong>Allow (អនុញ្ញាត)</strong> ➔ ចុច <strong>Close</strong>។
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#E5007E] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      ចូល <strong>Settings (ការកំណត់)</strong> លើ iPhone ➔ ចុច{' '}
                      <strong>Profile Downloaded</strong> (នៅខាងលើគេ)។
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#E5007E] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      ចុច <strong>Install (ដំឡើង)</strong> ➔ វាយលេខសម្ងាត់ទូរស័ព្ទ ➔{' '}
                      <strong>TIS ពិន្ទុ App</strong> នឹងលោតលើអេក្រង់ដើម iPhone ពេញអេក្រង់ជារៀងរហូត!
                    </span>
                  </li>
                </ol>
              </div>

              {/* Method 2: Classic 2-Second Safari Add to Home Screen */}
              <div className="p-3.5 rounded-2xl bg-[#F7F7FA] border border-slate-200 space-y-2">
                <div className="text-xs font-extrabold text-slate-800">
                  វិធីទី ២ (រហ័សបំផុត ២ វិនាទី — មិនបាច់ចូល Settings)៖
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white rounded-xl p-2 border border-slate-200/80">
                    <div className="w-7 h-7 mx-auto rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-1">
                      <Share className="w-4 h-4" />
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-800">1. ចុច Share</div>
                    <div className="text-[9.5px] text-slate-500">ក្នុង Safari ខាងក្រោម</div>
                  </div>
                  <div className="bg-white rounded-xl p-2 border border-slate-200/80">
                    <div className="w-7 h-7 mx-auto rounded-lg bg-pink-50 text-[#E5007E] flex items-center justify-center mb-1">
                      <PlusSquare className="w-4 h-4" />
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-800">2. Add to Home</div>
                    <div className="text-[9.5px] text-slate-500">អូសចុះក្រោមរក ➕</div>
                  </div>
                  <div className="bg-white rounded-xl p-2 border border-slate-200/80">
                    <div className="w-7 h-7 mx-auto rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-1">
                      <Check className="w-4 h-4" />
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-800">3. ចុច Add</div>
                    <div className="text-[9.5px] text-slate-500">បាន App មាន Logo TIS!</div>
                  </div>
                </div>
              </div>

              {/* Optional Direct .IPA Link if Admin configured one */}
              {releaseLinks.iosIpaUrl && (
                <a
                  href={releaseLinks.iosIpaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" />
                  ទាញយកឯកសារ iPhone (.IPA)
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              )}
            </div>
          )}

          {/* Auto-Update Guarantee Box */}
          <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Rocket className="w-3.5 h-3.5" />
            </div>
            <div className="text-[11px] text-indigo-950 leading-relaxed">
              <strong>អាប់ដេតស្វ័យប្រវត្តិដូច Telegram / Facebook៖</strong> ពេល IT
              សាលាអាប់ដេតប្រព័ន្ធថ្មី គ្រូៗដែលបានដំឡើង App ទាំង Android និង iPhone
              នឹងឃើញផ្ទាំងជូនដំណឹង <strong>«មានកំណែថ្មី — សូមអាប់ដេត»</strong> ភ្លាមៗ
              ដោយមិនចាំបាច់លុបដំឡើងសាថ្មីឡើយ!
            </div>
          </div>

          {/* Share to Teachers' Telegram Group Utility */}
          <div className="pt-1 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedLink ? 'បានចម្លងតំណរួចរាល់!' : 'ចម្លងតំណដំឡើង App'}
            </button>
            <button
              type="button"
              onClick={() => void handleCopyTelegramGuide()}
              className="py-2.5 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              {copiedTelegram ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Send className="w-3.5 h-3.5 text-sky-600" />
              )}
              {copiedTelegram ? 'បានចម្លងសារ Telegram!' : 'ចម្លងសារផ្ញើចូល Telegram គ្រូ'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
