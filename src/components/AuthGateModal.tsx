import React, { useState } from 'react';
import { Cloud, Eye, EyeOff, KeyRound, Lock, ShieldCheck, Smartphone, User } from 'lucide-react';
import { loginCloud, setupFirstAdmin, type CloudUser } from '../utils/cloudApi';

interface AuthGateScreenProps {
  needsSetup: boolean;
  onAuthenticated: (user: CloudUser) => void;
  onOpenInstallApp?: () => void;
}

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  needsSetup,
  onAuthenticated,
  onOpenInstallApp,
}) => {
  const [username, setUsername] = useState(needsSetup ? 'admin' : '');
  const [fullName, setFullName] = useState(needsSetup ? 'ខៀន ធូ (Admin / IT)' : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (needsSetup) {
      if (password.length < 6) {
        setError('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។');
        return;
      }
      if (password !== confirmPassword) {
        setError('ពាក្យសម្ងាត់បញ្ជាក់មិនត្រូវគ្នាទេ។');
        return;
      }
    }

    setLoading(true);
    try {
      const res = needsSetup
        ? await setupFirstAdmin({ username, fullName, password })
        : await loginCloud({ username, password });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការចូលប្រព័ន្ធ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2B0622] via-[#3A0B2E] to-[#6B1551] flex items-center justify-center p-4 font-khmer">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-pink-200/30 overflow-hidden">
        {/* Top TIS Brand Banner */}
        <div className="px-7 pt-7 pb-5 text-center bg-gradient-to-b from-pink-50/70 to-white border-b border-slate-100">
          <div className="w-20 h-20 mx-auto rounded-full bg-white p-1 shadow-md border-2 border-[#F5C04A] flex items-center justify-center">
            <img
              src="/tis-logo.png"
              alt="TIS Logo"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <h1 className="font-moul text-lg text-[#3A0B2E] mt-3">សាលាអន្តរជាតិ ធានស៊ីន</h1>
          <div className="text-[11px] font-bold tracking-widest uppercase text-amber-700">
            TIS GradeSheet Studio • Cloud Edition
          </div>
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
            <Cloud className="w-3.5 h-3.5 text-emerald-600" />
            {needsSetup
              ? 'រៀបចំគណនី Admin / IT ដំបូងបំផុត'
              : 'ចូលប្រព័ន្ធគ្រប់គ្រងពិន្ទុតាម Cloud'}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {needsSetup && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <div className="font-bold flex items-center gap-1.5 mb-0.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                សូមបង្កើតគណនី Admin ដំបូងសម្រាប់សាលា
              </div>
              ក្រោយពេលបង្កើតរួច អ្នកអាចចូលទៅបង្កើតគណនីឱ្យគ្រូបង្រៀនម្នាក់ៗ និងកំណត់ថ្នាក់តាមចិត្តបានភ្លាម!
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ឈ្មោះគណនី (Username ឬ Email)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ឧ. admin ឬ teacher.g1"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/25 focus:border-[#E5007E]"
              />
            </div>
          </div>

          {needsSetup && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ឈ្មោះពេញអ្នកគ្រប់គ្រង (Full Name)
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="ឧ. ខៀន ធូ (Admin / IT)"
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/25 focus:border-[#E5007E]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ពាក្យសម្ងាត់ (Password)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? 'យ៉ាងតិច ៦ តួអក្សរ...' : 'បញ្ចូលពាក្យសម្ងាត់...'}
                className="w-full pl-9 pr-10 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/25 focus:border-[#E5007E]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {needsSetup && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                បញ្ជាក់ពាក្យសម្ងាត់ម្តងទៀត
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="វាយពាក្យសម្ងាត់ដូចខាងលើ..."
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/25 focus:border-[#E5007E]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#E5007E] hover:bg-[#c8006e] disabled:opacity-50 text-white text-sm font-bold shadow-md shadow-pink-500/25 transition cursor-pointer"
          >
            {loading
              ? 'កំពុងដំណើរការ...'
              : needsSetup
                ? 'បង្កើតគណនី Admin & ចាប់ផ្តើមប្រើប្រាស់'
                : 'ចូលប្រព័ន្ធ (Sign In)'}
          </button>

          {onOpenInstallApp && (
            <button
              type="button"
              onClick={onOpenInstallApp}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#F7F2FA] to-pink-50 hover:from-pink-50 hover:to-pink-100/80 border border-pink-200/90 text-[#3A0B2E] text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#E5007E]" />
              ដំឡើងជា App លើទូរស័ព្ទ (Android & iPhone • ឥតគិតថ្លៃ)
            </button>
          )}

          {!needsSetup && (
            <p className="text-[11px] text-center text-slate-400 pt-1">
              ភ្លេចពាក្យសម្ងាត់ ឬមិនទាន់មានគណនី? សូមទាក់ទងការិយាល័យរដ្ឋបាល និង IT សាលា TIS។
            </p>
          )}
        </form>
      </div>
    </div>
  );
};
