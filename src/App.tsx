import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  Cloud,
  CloudAlert,
  Download,
  FileSpreadsheet,
  IdCard,
  Layers,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  RefreshCw,
  Send,
  Smartphone,
  Table2,
  UserCog,
  X,
} from 'lucide-react';
import { AdminUsersModal, ChangePasswordModal } from './components/AdminUsersModal';
import { AnalyticsView } from './components/AnalyticsView';
import { AttendanceView } from './components/AttendanceView';
import { AuthGateScreen } from './components/AuthGateModal';
import { CertificateView } from './components/CertificateView';
import { InstallAppModal } from './components/InstallAppModal';
import { MobileScoreEntry } from './components/MobileScoreEntry';
import { UpdatePromptModal } from './components/UpdatePromptModal';
import {
  AuditModal,
  CreateClassModal,
  ImportModal,
  SubjectSettingsModal,
} from './components/Modals';
import { PrintSheetView } from './components/PrintSheetView';
import { ReportCardView } from './components/ReportCardView';
import { ScoreEditorGrid } from './components/ScoreEditorGrid';
import { Sidebar } from './components/Sidebar';
import { TermSummaryView } from './components/TermSummaryView';
import { createInitialSheets } from './data/initialSheets';
import type { ExamType, GradeSheet, PrintConfig, TermCode } from './types/gradebook';
import {
  auditSheet,
  computeSheetResults,
  DEFAULT_GRADE_SCALE,
  getBaseClassName,
  getClassKey,
  getNextKhmerMonth,
  getSheetPeriodLabel,
  getSheetTerm,
  inferTermFromMonth,
  KHMER_MONTHS,
  sortClassSheetsChronologically,
  TERM_LIST,
  TERM_META,
  uid,
} from './utils/calculations';
import {
  bulkPushCloudSheets,
  deleteCloudSheet,
  fetchAuthStatus,
  fetchCloudSheets,
  logoutCloud,
  saveCloudSheet,
  type CloudUser,
} from './utils/cloudApi';
import {
  exportSheetsToExcel,
  exportSheetToCsv,
  exportWorkspaceJson,
} from './utils/excelExport';
import { usePwaInstall } from './utils/usePwaInstall';

const STORAGE_KEY = 'tis_gradesheet_studio_v3_standard';

type ActiveView =
  | 'editor'
  | 'attendance'
  | 'summary'
  | 'print'
  | 'cards'
  | 'certificates'
  | 'analytics';

function sanitizeSheet(raw: Partial<GradeSheet>): GradeSheet {
  const fallback = createInitialSheets()[0];
  const subjects =
    Array.isArray(raw.subjects) && raw.subjects.length > 0 ? raw.subjects : fallback.subjects;
  const students = Array.isArray(raw.students)
    ? raw.students.map((st, idx) => ({
        id: st.id || uid('st'),
        studentNo: typeof st.studentNo === 'number' ? st.studentNo : idx + 1,
        name: typeof st.name === 'string' ? st.name : '',
        gender: st.gender === 'M' || st.gender === 'F' ? st.gender : ('' as const),
        scores: st.scores && typeof st.scores === 'object' ? st.scores : {},
        excusedAbsences: typeof st.excusedAbsences === 'number' ? st.excusedAbsences : 0,
        unexcusedAbsences: typeof st.unexcusedAbsences === 'number' ? st.unexcusedAbsences : 0,
        remarks: typeof st.remarks === 'string' ? st.remarks : '',
      }))
    : [];

  return {
    id: raw.id || uid('sheet'),
    tabName: raw.tabName || raw.gradeLevel || 'Untitled Class',
    schoolName: raw.schoolName || fallback.schoolName,
    program: raw.program || 'English',
    gradeLevel: raw.gradeLevel || 'Grade 1',
    examType: raw.examType || 'ប្រចាំខែ',
    term: getSheetTerm({ term: raw.term, month: raw.month || 'តុលា' }),
    month: raw.month || 'តុលា',
    resultMonth: raw.resultMonth || raw.month || 'តុលា',
    year: raw.year || '2026',
    subjectGroupTitle: raw.subjectGroupTitle || 'Core Subjects (English)',
    averageMode: raw.averageMode === 'all-subjects' ? 'all-subjects' : 'scored-only',
    passThreshold: typeof raw.passThreshold === 'number' ? raw.passThreshold : 50,
    gradeScale:
      Array.isArray(raw.gradeScale) && raw.gradeScale.length > 0
        ? raw.gradeScale
        : [...DEFAULT_GRADE_SCALE],
    subjects,
    students,
    dailyAttendance:
      raw.dailyAttendance && typeof raw.dailyAttendance === 'object' ? raw.dailyAttendance : {},
    isLocked: Boolean(raw.isLocked),
    showAttendanceCols: Boolean(raw.showAttendanceCols),
    printConfig: {
      ...fallback.printConfig,
      ...(raw.printConfig || {}),
    },
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

function loadInitialSheets(): GradeSheet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item) => sanitizeSheet(item as Partial<GradeSheet>));
      }
    }
    const prevRaw =
      localStorage.getItem('tis_gradesheet_studio_v2_portrait') ??
      localStorage.getItem('tis_gradesheet_studio_v1');
    if (prevRaw) {
      const parsed = JSON.parse(prevRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item) => {
          const clean = sanitizeSheet(item as Partial<GradeSheet>);
          return {
            ...clean,
            printConfig: {
              ...clean.printConfig,
              orientation: 'portrait',
              headerLayout: 'moeys-standard',
              academicYear: clean.printConfig.academicYear || '២០២៥-២០២៦',
              showKingdomHeader: true,
              showWallBorder: true,
              showRemarksCol: true,
            },
          };
        });
      }
    }
  } catch {
    // fallback to defaults
  }
  return createInitialSheets();
}

export default function App() {
  const initialLoaded = useMemo(() => loadInitialSheets(), []);

  const [sheets, setSheets] = useState<GradeSheet[]>(initialLoaded);
  const [activeSheetId, setActiveSheetId] = useState<string>(() => {
    const param = new URLSearchParams(window.location.search).get('sheet');
    if (param) {
      const byId = initialLoaded.find((s) => s.id === param);
      if (byId) return byId.id;
      const idx = Number(param);
      if (!Number.isNaN(idx) && initialLoaded[idx]) return initialLoaded[idx].id;
    }
    return initialLoaded[0]?.id ?? '';
  });

  const [activeView, setActiveView] = useState<ActiveView>(() => {
    const v = new URLSearchParams(window.location.search).get('view');
    if (
      v === 'attendance' ||
      v === 'summary' ||
      v === 'print' ||
      v === 'cards' ||
      v === 'certificates' ||
      v === 'analytics' ||
      v === 'editor'
    )
      return v;
    return 'editor';
  });

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [forceEditorLayout, setForceEditorLayout] = useState<'auto' | 'mobile' | 'desktop'>('auto');

  useEffect(() => {
    const onResize = () => {
      setIsMobileViewport(window.innerWidth < 768);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const useMobileScoreUi =
    forceEditorLayout === 'mobile' || (forceEditorLayout === 'auto' && isMobileViewport);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [highlightedStudentId, setHighlightedStudentId] = useState<string | null>(null);
  const [showAddPeriodBar, setShowAddPeriodBar] = useState(false);
  const [newPeriodMonth, setNewPeriodMonth] = useState<string>('ធ្នូ');
  const [newPeriodExamType, setNewPeriodExamType] = useState<ExamType>('ប្រចាំខែ');
  const [newPeriodTerm, setNewPeriodTerm] = useState<TermCode>('Term 1');
  const [timelineTermFilter, setTimelineTermFilter] = useState<'ALL' | TermCode>('ALL');

  // Undo / Redo stacks with typing coalescing
  const [historyPast, setHistoryPast] = useState<GradeSheet[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<GradeSheet[][]>([]);
  const lastCoalesceTimeRef = useRef<number>(0);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('install') === '1';
  });
  const [installBannerDismissed, setInstallBannerDismissed] = useState(false);
  const pwa = usePwaInstall();

  // Cloud Database + Authentication State
  const [authChecking, setAuthChecking] = useState(true);
  const [cloudEnabled, setCloudEnabled] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const [cloudReadyForSync, setCloudReadyForSync] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const cloudSaveTimerRef = useRef<number | null>(null);
  const dirtySheetIdsRef = useRef<Set<string>>(new Set());

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Load sheets from Neon Postgres Cloud once authenticated
  const syncFromCloud = useCallback(
    async (user: CloudUser, notify = false) => {
      try {
        setSyncStatus('saving');
        setSyncError(null);
        const remote = await fetchCloudSheets();
        if (remote.length > 0) {
          const sanitized = remote.map((s) => sanitizeSheet(s));
          setSheets(sanitized);
          setActiveSheetId((prev) =>
            sanitized.some((s) => s.id === prev) ? prev : sanitized[0]?.id ?? ''
          );
          if (notify) showToast(`បានទាញទិន្នន័យចុងក្រោយពី Cloud (${sanitized.length} តារាង)!`);
        } else if (user.role === 'admin') {
          // Brand-new empty Cloud DB -> automatically push existing local/initial sheets!
          const seedList = loadInitialSheets();
          await bulkPushCloudSheets(seedList, false);
          setSheets(seedList);
          setActiveSheetId(seedList[0]?.id ?? '');
          showToast(`បានបង្ហោះទិន្នន័យសាលាទាំង ${seedList.length} ថ្នាក់ទៅ Cloud Database រួចរាល់!`);
        } else {
          setSheets([]);
          setActiveSheetId('');
        }
        setCloudReadyForSync(true);
        setSyncStatus('saved');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Cloud sync error');
      }
    },
    [showToast]
  );

  // Check Cloud Auth on mount
  useEffect(() => {
    let active = true;
    void fetchAuthStatus().then((res) => {
      if (!active) return;
      setCloudEnabled(res.cloudEnabled);
      setNeedsSetup(res.needsSetup);
      setCloudUser(res.user);
      setAuthChecking(false);
      if (res.cloudEnabled && res.user) {
        void syncFromCloud(res.user, false);
      }
    });
    return () => {
      active = false;
    };
  }, [syncFromCloud]);

  // Persist to localStorage (only in local mode or as quick cache when non-empty)
  useEffect(() => {
    if (sheets.length === 0) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sheets));
    } catch {
      // ignore storage quota errors
    }
  }, [sheets]);

  const scheduleCloudSheetSave = useCallback(
    (sheetId: string) => {
      if (!cloudEnabled || !cloudUser || !cloudReadyForSync) return;
      dirtySheetIdsRef.current.add(sheetId);
      setSyncStatus('saving');
      if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = window.setTimeout(() => {
        const idsToSave = Array.from(dirtySheetIdsRef.current);
        dirtySheetIdsRef.current.clear();
        setSheets((currentList) => {
          const toSave = currentList.filter((s) => idsToSave.includes(s.id));
          if (toSave.length > 0) {
            void Promise.all(toSave.map((sh) => saveCloudSheet(sh)))
              .then(() => {
                setSyncStatus('saved');
                setSyncError(null);
              })
              .catch((err) => {
                setSyncStatus('error');
                setSyncError(err instanceof Error ? err.message : 'រក្សាទុកមិនជោគជ័យ');
              });
          }
          return currentList;
        });
      }, 750);
    },
    [cloudEnabled, cloudUser, cloudReadyForSync]
  );

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) ?? sheets[0],
    [sheets, activeSheetId]
  );

  const availableClassNames = useMemo(() => {
    const set = new Set<string>();
    sheets.forEach((s) => set.add(getBaseClassName(s)));
    return Array.from(set).sort();
  }, [sheets]);

  const { rows: computedRows, summary: computedSummary } = useMemo(
    () => (activeSheet ? computeSheetResults(activeSheet) : { rows: [], summary: computeSheetResults(createInitialSheets()[0]).summary }),
    [activeSheet]
  );

  const auditIssues = useMemo(
    () => (activeSheet ? auditSheet(activeSheet, computedRows) : []),
    [activeSheet, computedRows]
  );

  const commitSheetsChange = useCallback(
    (updater: (prev: GradeSheet[]) => GradeSheet[], coalesce = false) => {
      const now = Date.now();
      const shouldPushHistory = !coalesce || now - lastCoalesceTimeRef.current > 700;
      if (coalesce) {
        lastCoalesceTimeRef.current = now;
      } else {
        lastCoalesceTimeRef.current = 0;
      }

      setSheets((prev) => {
        const next = updater(prev);
        if (shouldPushHistory) {
          setHistoryPast((past) => [...past.slice(-29), prev]);
          setHistoryFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    lastCoalesceTimeRef.current = 0;
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setSheets((current) => {
        setHistoryFuture((future) => [current, ...future.slice(0, 29)]);
        return previous;
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    lastCoalesceTimeRef.current = 0;
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setSheets((current) => {
        setHistoryPast((past) => [...past.slice(-29), current]);
        return next;
      });
      return future.slice(1);
    });
  }, []);

  // Global Ctrl+Z / Ctrl+Y shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const updateActiveSheet = useCallback(
    (updater: (prev: GradeSheet) => GradeSheet, coalesce = false) => {
      if (!activeSheet) return;
      const targetId = activeSheet.id;
      commitSheetsChange(
        (prevList) =>
          prevList.map((s) =>
            s.id === targetId
              ? { ...updater(s), updatedAt: new Date().toISOString() }
              : s
          ),
        coalesce
      );
      scheduleCloudSheetSave(targetId);
    },
    [activeSheet, commitSheetsChange, scheduleCloudSheetSave]
  );

  const handleUpdatePrintConfig = useCallback(
    (patch: Partial<PrintConfig>) => {
      updateActiveSheet((prev) => ({
        ...prev,
        printConfig: { ...prev.printConfig, ...patch },
      }));
    },
    [updateActiveSheet]
  );

  const handleUpdateStudentRemark = useCallback(
    (studentId: string, remarks: string) => {
      updateActiveSheet(
        (prev) => ({
          ...prev,
          students: prev.students.map((st) => (st.id === studentId ? { ...st, remarks } : st)),
        }),
        true
      );
    },
    [updateActiveSheet]
  );

  const handleJumpToStudent = useCallback((studentId: string) => {
    setActiveView('editor');
    setHighlightedStudentId(studentId);
    setTimeout(() => {
      const el = document.getElementById(`student-row-${studentId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    setTimeout(() => {
      setHighlightedStudentId((curr) => (curr === studentId ? null : curr));
    }, 2200);
  }, []);

  const handleCreateSheet = (newSheet: GradeSheet) => {
    commitSheetsChange((prev) => [...prev, newSheet]);
    setActiveSheetId(newSheet.id);
    setActiveView('editor');
    if (cloudEnabled && cloudUser) {
      setSyncStatus('saving');
      void saveCloudSheet(newSheet)
        .then(() => setSyncStatus('saved'))
        .catch(() => setSyncStatus('error'));
    }
    showToast(`បានបង្កើតតារាង «${newSheet.tabName}» ជោគជ័យ!`);
  };

  const handleCreatePeriodForClass = (
    baseSheetId: string,
    targetMonth: string,
    targetExamType: ExamType,
    keepRosterOnly = true,
    targetTerm?: TermCode
  ) => {
    const src = sheets.find((s) => s.id === baseSheetId);
    if (!src) return;
    const baseName = getBaseClassName(src);
    const classKey = getClassKey(src);
    const resolvedTerm: TermCode = targetTerm ?? inferTermFromMonth(targetMonth);

    // Prevent accidental duplicate of the exact same month + examType + term for this class
    const existing = sheets.find(
      (s) =>
        getClassKey(s) === classKey &&
        s.month === targetMonth &&
        s.examType === targetExamType &&
        getSheetTerm(s) === resolvedTerm &&
        s.year === src.year
    );
    if (existing) {
      setActiveSheetId(existing.id);
      setShowAddPeriodBar(false);
      showToast(`តារាង «${existing.tabName}» មានរួចហើយ — បានបើកជូនអ្នកភ្លាមៗ!`);
      return;
    }

    const periodSuffix =
      targetExamType === 'ប្រចាំខែ'
        ? `${resolvedTerm} - ${targetMonth}`
        : `${resolvedTerm} - ${targetExamType}`;

    const cloned: GradeSheet = {
      ...src,
      id: uid('sheet'),
      examType: targetExamType,
      term: resolvedTerm,
      month: targetMonth,
      resultMonth: targetMonth,
      tabName: `${baseName} (${periodSuffix})`,
      dailyAttendance: {},
      isLocked: false,
      subjects: src.subjects.map((subj) => ({ ...subj })),
      students: src.students.map((st, idx) => ({
        ...st,
        id: uid('st'),
        studentNo: idx + 1,
        scores: keepRosterOnly
          ? Object.fromEntries(src.subjects.map((subj) => [subj.id, null]))
          : { ...st.scores },
        excusedAbsences: 0,
        unexcusedAbsences: 0,
        remarks: '',
      })),
      printConfig: {
        ...src.printConfig,
        signatureMonth: targetMonth,
        signatureYear: src.year,
      },
      updatedAt: new Date().toISOString(),
    };
    commitSheetsChange((prev) => [...prev, cloned]);
    setActiveSheetId(cloned.id);
    setShowAddPeriodBar(false);
    setActiveView('editor');
    if (cloudEnabled && cloudUser) {
      setSyncStatus('saving');
      void saveCloudSheet(cloned)
        .then(() => setSyncStatus('saved'))
        .catch(() => setSyncStatus('error'));
    }
    showToast(`បានបង្កើតតារាង «${cloned.tabName}» ដោយរក្សាឈ្មោះសិស្សទាំង ${cloned.students.length} នាក់!`);
  };

  const handleDuplicateNextMonth = (id: string) => {
    const src = sheets.find((s) => s.id === id);
    if (!src) return;
    const nextMonth = getNextKhmerMonth(src.month);
    handleCreatePeriodForClass(id, nextMonth, 'ប្រចាំខែ', true);
  };

  // All monthly & semester sheets belonging to the currently selected class
  const activeClassSheets = useMemo(() => {
    if (!activeSheet) return [];
    const k = getClassKey(activeSheet);
    return sortClassSheetsChronologically(sheets.filter((s) => getClassKey(s) === k));
  }, [sheets, activeSheet]);

  const handleExportClassPackageJson = () => {
    const className = getBaseClassName(activeSheet);
    const payload = JSON.stringify(activeClassSheets, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TIS_Class_${className.replace(/\s+/g, '_')}_${activeSheet.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      `បានទាញយកឯកសារថ្នាក់ ${className} (${activeClassSheets.length} ខែ) សម្រាប់ផ្ញើជូនរដ្ឋបាលតាម Telegram!`
    );
  };

  const handleDeleteSheet = (id: string) => {
    if (sheets.length <= 1) return;
    const target = sheets.find((s) => s.id === id);
    if (!window.confirm(`តើអ្នកប្រាកដថាចង់លុបតារាង «${target?.tabName}» មែនទេ?`)) return;
    commitSheetsChange((prev) => prev.filter((s) => s.id !== id));
    if (activeSheetId === id) {
      const remaining = sheets.filter((s) => s.id !== id);
      setActiveSheetId(remaining[0]?.id ?? '');
    }
    if (cloudEnabled && cloudUser) {
      void deleteCloudSheet(id).catch(() => setSyncStatus('error'));
    }
    showToast('បានលុបតារាងថ្នាក់រួចរាល់');
  };

  const handleAutoFixAudit = () => {
    updateActiveSheet((prev) => ({
      ...prev,
      resultMonth: prev.month,
      students: prev.students.map((st, idx) => ({ ...st, studentNo: idx + 1 })),
      printConfig: {
        ...prev.printConfig,
        signatureMonth: prev.month,
        signatureYear: prev.year,
      },
    }));
    showToast('បានជួសជុលខែ និងលេខរៀង (ល.រ) ស្វ័យប្រវត្តិរួចរាល់!');
  };

  const handleExportExcel = async (targetSheets: GradeSheet[], fileName: string) => {
    try {
      await exportSheetsToExcel(targetSheets, fileName);
      showToast(`បានទាញយកឯកសារ Excel (${fileName}.xlsx) ដោយមាន Logo និងរូបមន្តស្វ័យប្រវត្តិ!`);
    } catch {
      showToast('មានបញ្ហាក្នុងការបង្កើតឯកសារ Excel');
    }
  };

  const handleResetSampleData = () => {
    if (
      !window.confirm(
        'តើអ្នកចង់ផ្ទុកទិន្នន័យដើមទាំង ៥ ថ្នាក់ (Grade 1, Grade 3 x3, Grade 4) ឡើងវិញមែនទេ?'
      )
    ) {
      return;
    }
    const fresh = createInitialSheets();
    commitSheetsChange(() => fresh);
    setActiveSheetId(fresh[0].id);
    if (cloudEnabled && cloudUser?.role === 'admin') {
      void bulkPushCloudSheets(fresh, true).then(() => setSyncStatus('saved'));
    }
    showToast('បានផ្ទុកទិន្នន័យដើមទាំង ៥ ថ្នាក់ឡើងវិញ!');
  };

  const handleLogout = async () => {
    await logoutCloud();
    setCloudUser(null);
    setCloudReadyForSync(false);
    setShowAccountModal(false);
    showToast('បានចាកចេញពីប្រព័ន្ធរួចរាល់');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#3A0B2E] flex flex-col items-center justify-center text-white font-khmer gap-3">
        <div className="w-16 h-16 rounded-full bg-white p-1 shadow-lg">
          <img src="/tis-logo.png" alt="TIS Logo" className="w-full h-full object-contain rounded-full" />
        </div>
        <div className="text-sm font-bold">កំពុងភ្ជាប់ទៅ TIS GradeSheet Studio...</div>
      </div>
    );
  }

  if (cloudEnabled && (!cloudUser || needsSetup)) {
    return (
      <>
        <AuthGateScreen
          needsSetup={needsSetup}
          onAuthenticated={(user) => {
            setNeedsSetup(false);
            setCloudUser(user);
            void syncFromCloud(user, false);
          }}
          onOpenInstallApp={() => setShowInstallModal(true)}
        />
        {showInstallModal && (
          <InstallAppModal
            pwa={pwa}
            onClose={() => setShowInstallModal(false)}
            onNotify={showToast}
          />
        )}
        <UpdatePromptModal />
      </>
    );
  }

  if (!activeSheet) {
    return (
      <div className="min-h-screen bg-[#F5F4F8] flex items-center justify-center p-6 font-khmer">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center shadow-sm space-y-3">
          <img src="/tis-logo.png" alt="TIS" className="w-16 h-16 mx-auto object-contain" />
          <h2 className="text-base font-extrabold text-[#3A0B2E]">
            មិនទាន់មានថ្នាក់ដែលបានកំណត់ជូនគណនីនេះទេ
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            សួស្តី <strong>{cloudUser?.fullName}</strong>! សូមទាក់ទង Admin / IT របស់សាលា TIS ដើម្បីកំណត់ថ្នាក់បង្រៀនឱ្យគណនី <code>@{cloudUser?.username}</code> របស់អ្នក។
          </p>
          <div className="flex justify-center gap-2 pt-2">
            {cloudUser && (
              <button
                type="button"
                onClick={() => void syncFromCloud(cloudUser, true)}
                className="px-3.5 py-2 rounded-xl bg-[#E5007E] text-white text-xs font-bold cursor-pointer"
              >
                ពិនិត្យម្តងទៀត (Refresh)
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              ចាកចេញ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="print-root min-h-screen w-full max-w-full overflow-x-clip flex bg-[#F7F7FA] text-slate-900">
      {/* Desktop Left Sidebar (Collapsible, hidden on mobile screens) */}
      {sidebarOpen && (
        <div className="hidden lg:block no-print">
          <Sidebar
            sheets={sheets}
            activeSheetId={activeSheet.id}
            onSelectSheet={(id) => {
              setActiveSheetId(id);
              setSelectedStudentId(null);
            }}
            onCreateSheet={() => setShowCreateModal(true)}
            onDuplicateNextMonth={handleDuplicateNextMonth}
            onDeleteSheet={handleDeleteSheet}
            onOpenImport={() => setShowImportModal(true)}
            onExportAllExcel={() =>
              handleExportExcel(sheets, `TIS_ScoreSheets_All_${activeSheet.year}`)
            }
            onBackupJson={() => {
              exportWorkspaceJson(sheets);
              showToast('បានទាញយកឯកសារ Backup (.json) រួចរាល់!');
            }}
            onResetSampleData={handleResetSampleData}
            onOpenInstallApp={() => setShowInstallModal(true)}
          />
        </div>
      )}

      {/* Mobile / Tablet Slide-Over Class Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print flex">
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 max-w-[85vw] h-full shadow-2xl">
            <Sidebar
              sheets={sheets}
              activeSheetId={activeSheet.id}
              onSelectSheet={(id) => {
                setActiveSheetId(id);
                setSelectedStudentId(null);
                setMobileDrawerOpen(false);
              }}
              onCreateSheet={() => {
                setMobileDrawerOpen(false);
                setShowCreateModal(true);
              }}
              onDuplicateNextMonth={(id) => {
                handleDuplicateNextMonth(id);
                setMobileDrawerOpen(false);
              }}
              onDeleteSheet={handleDeleteSheet}
              onOpenImport={() => {
                setMobileDrawerOpen(false);
                setShowImportModal(true);
              }}
              onExportAllExcel={() => {
                setMobileDrawerOpen(false);
                void handleExportExcel(sheets, `TIS_ScoreSheets_All_${activeSheet.year}`);
              }}
              onBackupJson={() => {
                setMobileDrawerOpen(false);
                exportWorkspaceJson(sheets);
                showToast('បានទាញយកឯកសារ Backup (.json) រួចរាល់!');
              }}
              onResetSampleData={() => {
                setMobileDrawerOpen(false);
                handleResetSampleData();
              }}
              onOpenInstallApp={() => {
                setMobileDrawerOpen(false);
                setShowInstallModal(true);
              }}
            />
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute top-[calc(env(safe-area-inset-top,0px)+14px)] right-3 p-1.5 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              aria-label="បិទបញ្ជីថ្នាក់"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Right Main Area */}
      <div className="print-wrapper flex-1 min-w-0 w-full max-w-full flex flex-col">
        {/* Dribbble-Inspired Airy iOS Mobile Greeting Bar (< lg) with full iPhone Safe-Area clearance */}
        <header className="no-print lg:hidden sticky top-0 z-30 w-full bg-[#F7F7FA]/95 backdrop-blur-md border-b border-slate-200/60 px-4 pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-2.5 font-khmer">
          <div className="max-w-md w-full mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            aria-label="បើកបញ្ជីថ្នាក់"
          >
            <div className="w-11 h-11 rounded-full bg-[#E3D8F5] p-0.5 shadow-2xs shrink-0 flex items-center justify-center ring-2 ring-white">
              <img
                src="/tis-logo.png"
                alt="TIS Logo"
                className="w-full h-full object-contain rounded-full bg-white"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-extrabold text-[#18181B] truncate leading-tight">
                សួស្តី, {cloudUser ? cloudUser.fullName : 'គ្រូបង្រៀន TIS'}
              </div>
              {/* Dribbble-style mini horizontal completion progress bar */}
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-[#7C3AED] shrink-0">
                  {activeSheet.program}
                </span>
                <div className="w-20 h-1.5 rounded-full bg-slate-200/90 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#A78BFA] to-[#E5007E]"
                    style={{
                      width: `${
                        computedSummary.totalStudents > 0
                          ? Math.round(
                              (computedSummary.scoredStudentsCount /
                                computedSummary.totalStudents) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {!pwa.isStandalone && (
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                className="w-10 h-10 rounded-full bg-[#FADFE9] border border-pink-200 shadow-2xs flex items-center justify-center text-[#3A0B2E] cursor-pointer"
                aria-label="ដំឡើង App លើទូរស័ព្ទ"
                title="ដំឡើង App លើទូរស័ព្ទ (ឥតគិតថ្លៃ)"
              >
                <Smartphone className="w-4 h-4 text-[#E5007E]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center text-[#18181B] cursor-pointer"
              aria-label="បញ្ជីថ្នាក់"
              title="ប្តូរថ្នាក់"
            >
              <Menu className="w-4 h-4" />
            </button>

            {cloudEnabled && cloudUser && (
              <>
                <button
                  type="button"
                  onClick={() => void syncFromCloud(cloudUser, true)}
                  className={`w-10 h-10 rounded-full border shadow-2xs flex items-center justify-center cursor-pointer ${
                    syncStatus === 'error'
                      ? 'bg-red-50 border-red-200 text-red-600'
                      : syncStatus === 'saving'
                        ? 'bg-amber-50 border-amber-200 text-amber-700'
                        : 'bg-white border-slate-200/80 text-emerald-600'
                  }`}
                  title="Sync Cloud"
                >
                  {syncStatus === 'error' ? (
                    <CloudAlert className="w-4 h-4" />
                  ) : syncStatus === 'saving' ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Cloud className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAccountModal(true)}
                  className="w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center text-[#3A0B2E] cursor-pointer"
                  title={cloudUser.fullName}
                >
                  <UserCog className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center text-slate-500 hover:text-red-600 cursor-pointer"
                  title="ចាកចេញ"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
          </div>
        </header>

        {/* Full Desktop Top Navigation Bar (lg+) */}
        <header className="no-print hidden lg:flex sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-5 py-2.5 flex-wrap items-center justify-between gap-3 font-khmer">
          {/* Left: Sidebar Toggle + View Tabs */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen((o) => !o)}
              title={sidebarOpen ? 'លាក់បញ្ជីថ្នាក់ខាងឆ្វេង' : 'បង្ហាញបញ្ជីថ្នាក់ខាងឆ្វេង'}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition cursor-pointer"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveView('editor')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeView === 'editor'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-3.5 h-3.5 text-[#E5007E]" />
                បញ្ចូលពិន្ទុ
              </button>

              <button
                type="button"
                onClick={() => setActiveView('attendance')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeView === 'attendance'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                វត្តមានប្រចាំថ្ងៃ
              </button>

              <button
                type="button"
                onClick={() => setActiveView('summary')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeView === 'summary'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                បូកសរុប Term
              </button>

              <button
                type="button"
                onClick={() => setActiveView('print')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeView === 'print'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Printer className="w-3.5 h-3.5 text-[#E5007E]" />
                បោះពុម្ព A4
              </button>

              <button
                type="button"
                onClick={() => setActiveView('cards')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeView === 'cards'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <IdCard className="w-3.5 h-3.5 text-[#E5007E]" />
                ប័ណ្ណពិន្ទុ
              </button>

              <button
                type="button"
                onClick={() => setActiveView('certificates')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeView === 'certificates'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-amber-500" />
                ប័ណ្ណសរសើរ
              </button>

              <button
                type="button"
                onClick={() => setActiveView('analytics')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeView === 'analytics'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#E5007E]" />
                វិភាគ
              </button>
            </div>
          </div>

          {/* Right Export & Cloud User Quick Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            {cloudEnabled && cloudUser && (
              <>
                <button
                  type="button"
                  onClick={() => void syncFromCloud(cloudUser, true)}
                  title={
                    syncError
                      ? `កំហុស Cloud៖ ${syncError} (ចុចដើម្បីព្យាយាមម្តងទៀត)`
                      : 'ចុចដើម្បីទាញទិន្នន័យថ្មីបំផុតពី Cloud Database'
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    syncStatus === 'error'
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : syncStatus === 'saving'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {syncStatus === 'error' ? (
                    <CloudAlert className="w-3.5 h-3.5" />
                  ) : syncStatus === 'saving' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5" />
                  )}
                  {syncStatus === 'error'
                    ? 'Cloud Error'
                    : syncStatus === 'saving'
                      ? 'កំពុងរក្សាទុក...'
                      : 'Cloud រួចរាល់'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowAccountModal(true)}
                  title="គ្រប់គ្រងគណនីគ្រូ ឬប្តូរពាក្យសម្ងាត់"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#3A0B2E] hover:bg-[#531242] text-white text-[11px] font-bold cursor-pointer"
                >
                  <UserCog className="w-3.5 h-3.5 text-amber-300" />
                  <span className="max-w-[110px] truncate">{cloudUser.fullName}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  title="ចាកចេញពីប្រព័ន្ធ (Sign Out)"
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowInstallModal(true)}
              title="ដំឡើងកម្មវិធីលើទូរស័ព្ទ Android & iPhone ដោយឥតគិតថ្លៃ ១០០%"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[#3A0B2E] text-xs font-bold cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#E5007E]" />
              App ទូរស័ព្ទ
            </button>

            <button
              type="button"
              onClick={handleExportClassPackageJson}
              title="ទាញយកឯកសារថ្នាក់នេះ (.json) ដើម្បីផ្ញើជូនរដ្ឋបាល / IT តាម Telegram"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              ផ្ញើថ្នាក់នេះ
            </button>

            <button
              type="button"
              onClick={() => {
                exportSheetToCsv(activeSheet);
                showToast('បានទាញយកឯកសារ CSV រួចរាល់!');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>

            <button
              type="button"
              onClick={() =>
                handleExportExcel(
                  [activeSheet],
                  `TIS_${getBaseClassName(activeSheet)}_${activeSheet.month}_${activeSheet.year}`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel (.xlsx)
            </button>
          </div>
        </header>

        {/* Subtle Mobile Free-App Install Banner (Only shown on phone browser before installing) */}
        {!pwa.isStandalone && !installBannerDismissed && (
          <div className="no-print lg:hidden px-3 pt-1.5 max-w-md w-full mx-auto font-khmer">
            <div className="bg-gradient-to-r from-[#3A0B2E] via-[#531242] to-[#7D1454] text-white rounded-2xl px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-white p-0.5 shrink-0 flex items-center justify-center">
                  <img src="/tis-logo.png" alt="TIS" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold truncate">
                    ដំឡើង TIS App លើទូរស័ព្ទ (ឥតគិតថ្លៃ)
                  </div>
                  <div className="text-[9.5px] text-pink-200 truncate">
                    Android & iPhone • អាប់ដេតស្វ័យប្រវត្តិ
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowInstallModal(true)}
                  className="px-2.5 py-1 rounded-xl bg-[#F5C04A] hover:bg-amber-300 text-[#3A0B2E] text-[10.5px] font-extrabold cursor-pointer"
                >
                  ដំឡើង
                </button>
                <button
                  type="button"
                  onClick={() => setInstallBannerDismissed(true)}
                  className="p-1 text-pink-200 hover:text-white cursor-pointer"
                  aria-label="លាក់"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Per-Class Term & Monthly Period Timeline Bar (Hidden on Print) */}
        <div className="no-print bg-white border-b border-slate-200/80 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 font-khmer max-w-full">
          <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3A0B2E] mr-0.5 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-[#E5007E]" />
              <span className="hidden sm:inline">{getBaseClassName(activeSheet)}៖</span>
            </span>

            {/* Term Quick Tabs */}
            <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg shrink-0 mr-1">
              <button
                type="button"
                onClick={() => setTimelineTermFilter('ALL')}
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition cursor-pointer ${
                  timelineTermFilter === 'ALL'
                    ? 'bg-white text-[#3A0B2E] shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                ទាំងអស់
              </button>
              {TERM_LIST.map((t) => {
                const count = activeClassSheets.filter((s) => getSheetTerm(s) === t).length;
                const active = timelineTermFilter === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTimelineTermFilter(t);
                      const firstInTerm = activeClassSheets.find((s) => getSheetTerm(s) === t);
                      if (firstInTerm && firstInTerm.id !== activeSheet.id) {
                        setActiveSheetId(firstInTerm.id);
                        setSelectedStudentId(null);
                      }
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition cursor-pointer ${
                      active
                        ? TERM_META[t].activeClass
                        : count > 0
                          ? 'text-slate-700 hover:bg-white/70'
                          : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title={TERM_META[t].labelKh}
                  >
                    {TERM_META[t].short}
                    {count > 0 ? ` (${count})` : ''}
                  </button>
                );
              })}
            </div>

            {activeClassSheets
              .filter((sh) => timelineTermFilter === 'ALL' || getSheetTerm(sh) === timelineTermFilter)
              .map((sh) => {
                const isCurrent = sh.id === activeSheet.id;
                const shTerm = getSheetTerm(sh);
                return (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => {
                      setActiveSheetId(sh.id);
                      setSelectedStudentId(null);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      isCurrent
                        ? 'bg-[#3A0B2E] text-white border-[#3A0B2E] shadow-2xs'
                        : sh.examType === 'ប្រចាំខែ'
                          ? 'bg-slate-50 text-slate-700 border-slate-200 hover:border-pink-300 hover:bg-pink-50/50'
                          : 'bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-400'
                    }`}
                  >
                    {sh.isLocked && <Lock className="w-2.5 h-2.5" />}
                    {timelineTermFilter === 'ALL' && (
                      <span
                        className={`text-[9px] px-1 rounded font-extrabold ${
                          isCurrent ? 'bg-pink-500/80 text-white' : TERM_META[shTerm].badgeClass
                        }`}
                      >
                        {TERM_META[shTerm].short}
                      </span>
                    )}
                    {getSheetPeriodLabel(sh)}
                  </button>
                );
              })}

            {!showAddPeriodBar ? (
              <button
                type="button"
                onClick={() => {
                  const nextM = getNextKhmerMonth(activeSheet.month);
                  setNewPeriodMonth(nextM);
                  setNewPeriodTerm(
                    timelineTermFilter !== 'ALL' ? timelineTermFilter : inferTermFromMonth(nextM)
                  );
                  setNewPeriodExamType('ប្រចាំខែ');
                  setShowAddPeriodBar(true);
                }}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-pink-50 hover:bg-pink-100 text-[#E5007E] border border-dashed border-pink-300 transition cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                + ខែ / Term ថ្មី
              </button>
            ) : (
              <div className="inline-flex flex-wrap items-center gap-1.5 bg-pink-50/80 border border-pink-200 rounded-lg px-2 py-1">
                <select
                  value={newPeriodTerm}
                  onChange={(e) => setNewPeriodTerm(e.target.value as TermCode)}
                  className="text-[11px] font-bold bg-white border border-pink-200 rounded px-1.5 py-0.5 text-[#3A0B2E] focus:outline-none"
                >
                  {TERM_LIST.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={newPeriodExamType}
                  onChange={(e) => setNewPeriodExamType(e.target.value as ExamType)}
                  className="text-[11px] font-bold bg-white border border-pink-200 rounded px-1.5 py-0.5 focus:outline-none"
                >
                  <option value="ប្រចាំខែ">ប្រចាំខែ</option>
                  <option value="ប្រឡងបញ្ចប់ Term">ប្រឡងបញ្ចប់ Term</option>
                  <option value="ឆមាសទី ១">ប្រឡងឆមាសទី ១</option>
                  <option value="ឆមាសទី ២">ប្រឡងឆមាសទី ២</option>
                  <option value="ប្រចាំឆ្នាំ">ប្រចាំឆ្នាំ</option>
                </select>
                <select
                  value={newPeriodMonth}
                  onChange={(e) => setNewPeriodMonth(e.target.value)}
                  className="text-[11px] font-bold bg-white border border-pink-200 rounded px-1.5 py-0.5 focus:outline-none"
                >
                  {KHMER_MONTHS.map((m) => (
                    <option key={m} value={m}>
                      ខែ {m}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    handleCreatePeriodForClass(
                      activeSheet.id,
                      newPeriodMonth,
                      newPeriodExamType,
                      true,
                      newPeriodTerm
                    )
                  }
                  className="px-2.5 py-0.5 rounded bg-[#E5007E] hover:bg-[#c8006e] text-white text-[11px] font-bold cursor-pointer"
                >
                  បង្កើត
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddPeriodBar(false)}
                  className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {activeView === 'editor' && (
              <button
                type="button"
                onClick={() =>
                  setForceEditorLayout((curr) =>
                    curr === 'mobile' || (curr === 'auto' && isMobileViewport) ? 'desktop' : 'mobile'
                  )
                }
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#3A0B2E] bg-pink-50 hover:bg-pink-100 border border-pink-200 transition cursor-pointer"
                title="ប្តូររវាងទម្រង់ទូរស័ព្ទ (ក្តារចុចធំ) និងតារាង Excel ពេញ"
              >
                <Smartphone className="w-3 h-3 text-[#E5007E]" />
                {useMobileScoreUi ? 'ប្តូរទៅតារាង Excel' : 'សាកទម្រង់ទូរស័ព្ទ'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('summary')}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
            >
              <Layers className="w-3 h-3" />
              មើលតារាងបូកសរុបឆមាស ({activeClassSheets.length} វគ្គ) →
            </button>
          </div>
        </div>

        {/* Main Workspace Content */}
        <main className="print-main flex-1 p-3 sm:p-5 overflow-x-hidden pb-[calc(env(safe-area-inset-bottom,0px)+88px)] lg:pb-6">
          {activeView === 'editor' &&
            (useMobileScoreUi ? (
              <MobileScoreEntry
                sheet={activeSheet}
                rows={computedRows}
                summary={computedSummary}
                issues={auditIssues}
                onUpdateSheet={updateActiveSheet}
                onOpenStudentCard={(stId) => {
                  setSelectedStudentId(stId);
                  setActiveView('cards');
                }}
                onOpenAudit={() => setShowAuditModal(true)}
                onSwitchToDesktopTable={() => setForceEditorLayout('desktop')}
              />
            ) : (
              <ScoreEditorGrid
                sheet={activeSheet}
                rows={computedRows}
                summary={computedSummary}
                issues={auditIssues}
                canUndo={historyPast.length > 0}
                canRedo={historyFuture.length > 0}
                highlightedStudentId={highlightedStudentId}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onUpdateSheet={updateActiveSheet}
                onOpenSubjectSettings={() => setShowSubjectModal(true)}
                onOpenImport={() => setShowImportModal(true)}
                onOpenAudit={() => setShowAuditModal(true)}
                onOpenStudentCard={(stId) => {
                  setSelectedStudentId(stId);
                  setActiveView('cards');
                }}
              />
            ))}

          {activeView === 'attendance' && (
            <AttendanceView
              sheet={activeSheet}
              onUpdateSheet={updateActiveSheet}
              onNotify={showToast}
            />
          )}

          {activeView === 'summary' && (
            <TermSummaryView
              activeSheet={activeSheet}
              allSheets={sheets}
              onSelectSheet={(id) => {
                setActiveSheetId(id);
                setActiveView('editor');
              }}
              onCreatePeriodForClass={handleCreatePeriodForClass}
            />
          )}

          {activeView === 'print' && (
            <PrintSheetView
              activeSheet={activeSheet}
              allSheets={sheets}
              onUpdatePrintConfig={handleUpdatePrintConfig}
              onExportExcel={handleExportExcel}
            />
          )}

          {activeView === 'cards' && (
            <ReportCardView
              sheet={activeSheet}
              rows={computedRows}
              summary={computedSummary}
              selectedStudentId={selectedStudentId}
              onSelectStudentId={setSelectedStudentId}
              onUpdateStudentRemark={handleUpdateStudentRemark}
            />
          )}

          {activeView === 'certificates' && (
            <CertificateView
              sheet={activeSheet}
              rows={computedRows}
              selectedStudentId={selectedStudentId}
              onSelectStudentId={setSelectedStudentId}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView
              activeSheet={activeSheet}
              activeRows={computedRows}
              activeSummary={computedSummary}
              allSheets={sheets}
              onSelectSheet={(id) => setActiveSheetId(id)}
            />
          )}
        </main>

        {/* Dribbble-Inspired Floating Charcoal Pill Navigation Dock for Mobile / Tablet (< lg) */}
        <nav
          className="no-print lg:hidden fixed inset-x-2 bottom-[max(10px,env(safe-area-inset-bottom))] max-w-md mx-auto z-40 bg-[#18181B]/95 backdrop-blur-md rounded-full p-1 grid grid-cols-6 gap-0.5 shadow-[0_10px_30px_rgba(24,24,27,0.28)] font-khmer"
          aria-label="របារម៉ឺនុយទូរស័ព្ទ"
        >
          {(
            [
              ['editor', 'ពិន្ទុ', Table2],
              ['attendance', 'វត្តមាន', CalendarCheck2],
              ['summary', 'Term', Layers],
              ['cards', 'ប័ណ្ណ', IdCard],
              ['certificates', 'សរសើរ', Award],
              ['analytics', 'វិភាគ', BarChart3],
            ] as Array<[ActiveView, string, typeof Table2]>
          ).map(([viewKey, label, Icon]) => {
            const active = activeView === viewKey;
            return (
              <button
                key={viewKey}
                type="button"
                onClick={() => setActiveView(viewKey)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-full transition cursor-pointer ${
                  active
                    ? 'bg-[#FADFE9] text-[#3A0B2E] font-extrabold shadow-xs'
                    : 'text-slate-300 hover:text-white font-semibold'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="text-[9.5px] leading-tight truncate max-w-full px-1">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Modals */}
      {showCreateModal && (
        <CreateClassModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateSheet}
        />
      )}

      {showSubjectModal && (
        <SubjectSettingsModal
          sheet={activeSheet}
          onClose={() => setShowSubjectModal(false)}
          onSave={(updated) => {
            updateActiveSheet((prev) => ({ ...prev, ...updated }));
            showToast('បានរក្សាទុកការកំណត់មុខវិជ្ជា និងនិទ្ទេស!');
          }}
        />
      )}

      {showImportModal && (
        <ImportModal
          activeSheet={activeSheet}
          onClose={() => setShowImportModal(false)}
          onImportSheets={(imported, mode) => {
            const sanitized = imported.map((s) => sanitizeSheet(s));
            if (mode === 'replace') {
              commitSheetsChange(() => sanitized);
              setActiveSheetId(sanitized[0].id);
              if (cloudEnabled && cloudUser) {
                void bulkPushCloudSheets(sanitized, cloudUser.role === 'admin').then(() =>
                  setSyncStatus('saved')
                );
              }
              showToast(`ជំនួសទិន្នន័យជោគជ័យចំនួន ${sanitized.length} តារាង!`);
            } else if (mode === 'merge') {
              let updatedCount = 0;
              let addedCount = 0;
              const mergedToSave: GradeSheet[] = [];
              commitSheetsChange((prev) => {
                const next = [...prev];
                for (const incoming of sanitized) {
                  const incomingSig = `${getClassKey(incoming)}__${incoming.examType}__${incoming.month}__${incoming.year}`;
                  const matchIdx = next.findIndex(
                    (existing) =>
                      existing.id === incoming.id ||
                      `${getClassKey(existing)}__${existing.examType}__${existing.month}__${existing.year}` ===
                        incomingSig
                  );
                  if (matchIdx !== -1) {
                    const merged = { ...incoming, id: next[matchIdx].id };
                    next[matchIdx] = merged;
                    mergedToSave.push(merged);
                    updatedCount += 1;
                  } else {
                    next.push(incoming);
                    mergedToSave.push(incoming);
                    addedCount += 1;
                  }
                }
                return next;
              });
              if (cloudEnabled && cloudUser && mergedToSave.length > 0) {
                void bulkPushCloudSheets(mergedToSave, false).then(() => setSyncStatus('saved'));
              }
              showToast(
                `រួមបញ្ចូលជោគជ័យ (ធ្វើបច្ចុប្បន្នភាព ${updatedCount} តារាង • បន្ថែមថ្មី ${addedCount} តារាង)!`
              );
            } else {
              commitSheetsChange((prev) => [...prev, ...sanitized]);
              setActiveSheetId(sanitized[0].id);
              if (cloudEnabled && cloudUser) {
                void bulkPushCloudSheets(sanitized, false).then(() => setSyncStatus('saved'));
              }
              showToast(`នាំចូលជោគជ័យចំនួន ${sanitized.length} តារាង!`);
            }
          }}
          onAppendStudents={(newStudents) => {
            updateActiveSheet((prev) => {
              const startNo = prev.students.length;
              const renumbered = newStudents.map((st, idx) => ({
                ...st,
                studentNo: st.studentNo || startNo + idx + 1,
              }));
              return { ...prev, students: [...prev.students, ...renumbered] };
            });
            showToast(`បានបន្ថែមសិស្សថ្មី ${newStudents.length} នាក់!`);
          }}
        />
      )}

      {showAuditModal && (
        <AuditModal
          sheetName={activeSheet.tabName}
          issues={auditIssues}
          onClose={() => setShowAuditModal(false)}
          onAutoFixAll={handleAutoFixAudit}
          onJumpToStudent={handleJumpToStudent}
        />
      )}

      {showAccountModal &&
        cloudUser &&
        (cloudUser.role === 'admin' ? (
          <AdminUsersModal
            currentUser={cloudUser}
            allClassNames={availableClassNames}
            onClose={() => setShowAccountModal(false)}
            onNotify={showToast}
          />
        ) : (
          <ChangePasswordModal
            onClose={() => setShowAccountModal(false)}
            onSuccess={showToast}
          />
        ))}

      {showInstallModal && (
        <InstallAppModal
          pwa={pwa}
          onClose={() => setShowInstallModal(false)}
          onNotify={showToast}
        />
      )}

      {/* Live Telegram/Facebook-style In-App Update Notification Modal */}
      <UpdatePromptModal />

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-18 lg:bottom-5 right-3 left-3 sm:left-auto sm:right-5 z-50 bg-[#3A0B2E] text-white px-4 py-2.5 rounded-xl shadow-xl border border-pink-400/30 flex items-center gap-2 text-xs font-semibold font-khmer">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          {toast}
        </div>
      )}
    </div>
  );
}
