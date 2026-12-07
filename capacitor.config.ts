import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'kh.edu.tis.gradesheet',
  appName: 'TIS GradeSheet',
  webDir: 'dist',
  server: {
    // Live hybrid shell: connects straight to TIS Vercel Production + Neon Cloud DB
    // Every website deploy triggers our in-app Telegram-style Update Popup automatically!
    url: 'https://tis-gradesheet-studio.vercel.app',
    cleartext: false,
    allowNavigation: ['tis-gradesheet-studio.vercel.app', '*.vercel.app'],
  },
  android: {
    backgroundColor: '#F7F7FA',
    allowMixedContent: false,
  },
  ios: {
    backgroundColor: '#F7F7FA',
    contentInset: 'automatic',
  },
};

export default config;
