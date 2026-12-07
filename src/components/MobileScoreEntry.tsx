import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Delete,
  Eraser,
  Headphones,
  IdCard,
  Lock,
  LockOpen,
  Mic,
  Minus,
  Palette,
  PenLine,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  AuditIssue,
  ComputedStudentResult,
  Gender,
  GradeSheet,
  SheetSummary,
} from '../types/gradebook';
import { formatAvg, formatScore, getBaseClassName, uid } from '../utils/calculations';

interface MobileScoreEntryProps {
  sheet: GradeSheet;
  rows: ComputedStudentResult[];
  summary: SheetSummary;
  issues: AuditIssue[];
  teacherName?: string;
  onUpdateSheet: (updater: (prev: GradeSheet) => GradeSheet, coalesce?: boolean) => void;
  onOpenStudentCard: (studentId: string) => void;
  onOpenAudit: () => void;
  onSwitchToDesktopTable?: () => void;
}

type MobileScreen = 'hub' | 'subject' | 'student' | 'tracker';

interface KeypadTarget {
  studentId: string;
  subjectId: string;
}

const PASTEL_CARDS = [
  {
    bg: '#D8ECE6', // Dribbble Mint Sage
    barFill: '#C5E4DB',
    chipBg: '#BFE0D6',
    iconColor: '#0F766E',
  },
  {
    bg: '#E3D8F5', // Dribbble Soft Lavender (TIS Royal tint)
    barFill: '#CEBCEF',
    chipBg: '#C8B6EB',
    iconColor: '#6D28D9',
  },
  {
    bg: '#FADFE9', // TIS Soft Blush Rose
    barFill: '#F5C4D8',
    chipBg: '#F4BCD4',
    iconColor: '#C9006E',
  },
  {
    bg: '#FDEAB4', // TIS Warm Imperial Butter Gold
    barFill: '#FAD980',
    chipBg: '#F7D782',
    iconColor: '#B45309',
  },
  {
    bg: '#DBE7FB', // Soft Periwinkle
    barFill: '#C0D5F8',
    chipBg: '#BBD2F7',
    iconColor: '#1D4ED8',
  },
  {
    bg: '#FDE2D1', // Soft Apricot Peach
    barFill: '#FAC8AB',
    chipBg: '#F8C4A6',
    iconColor: '#C2410C',
  },
];

const AVATAR_TONES = [
  'bg-[#F9D7E7] text-[#9D174D]',
  'bg-[#DDD6FE] text-[#5B21B6]',
  'bg-[#FDE68A] text-[#92400E]',
  'bg-[#BAE6FD] text-[#075985]',
  'bg-[#BBF7D0] text-[#166534]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getSubjectIcon(name: string, idx: number) {
  const lower = name.toLowerCase();
  if (lower.includes('listen') || lower.includes('phonics') || lower.includes('听力')) {
    return Headphones;
  }
  if (lower.includes('writ') || lower.includes('书写')) return PenLine;
  if (lower.includes('speak') || lower.includes('present') || lower.includes('口语')) {
    return Mic;
  }
  if (lower.includes('art') || lower.includes('craft')) return Palette;
  const fallbacks = [BookOpen, Headphones, PenLine, Mic, Sparkles, Palette];
  return fallbacks[idx % fallbacks.length];
}

/* Subtle Dribbble-inspired open book + 4-point sparkles background watermark */
const CardWatermarkSvg: React.FC = () => (
  <svg
    className="absolute right-2 bottom-0 w-36 h-28 pointer-events-none select-none opacity-45"
    viewBox="0 0 160 120"
    fill="none"
    aria-hidden="true"
  >
    {/* 4-point sparkles */}
    <path d="M116 14 L119 22 L127 25 L119 28 L116 36 L113 28 L105 25 L113 22 Z" fill="#FFFFFF" />
    <path d="M142 36 L144 41 L149 43 L144 45 L142 50 L140 45 L135 43 L140 41 Z" fill="#FFFFFF" />
    <path d="M84 26 L85.5 30 L89.5 31.5 L85.5 33 L84 37 L82.5 33 L78.5 31.5 L82.5 30 Z" fill="#FFFFFF" />
    {/* Soft translucent open book silhouette */}
    <path
      d="M52 120 L68 72 C84 68 98 72 108 82 L126 56 C138 56 150 62 158 72 L144 120 Z"
      fill="#FFFFFF"
      fillOpacity="0.48"
    />
    <path
      d="M108 82 L94 120"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeOpacity="0.65"
    />
  </svg>
);

export const MobileScoreEntry: React.FC<MobileScoreEntryProps> = ({
  sheet,
  rows,
  summary,
  issues,
  onUpdateSheet,
  onOpenStudentCard,
  onOpenAudit,
  onSwitchToDesktopTable,
}) => {
  const [screen, setScreen] = useState<MobileScreen>('hub');
  const [activeSubjectId, setActiveSubjectId] = useState<string>(sheet.subjects[0]?.id ?? '');
  const [activeStudentId, setActiveStudentId] = useState<string>(rows[0]?.student.id ?? '');
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [search, setSearch] = useState('');
  const [onlyUnscored, setOnlyUnscored] = useState(false);

  // Custom thumb-friendly numeric keypad state
  const [keypadTarget, setKeypadTarget] = useState<KeypadTarget | null>(null);
  const [keypadDraft, setKeypadDraft] = useState<string>('');
  const [draftPristine, setDraftPristine] = useState<boolean>(true);

  // Quick Add Student form
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<Gender>('M');

  const isLocked = Boolean(sheet.isLocked);
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warning').length;

  useEffect(() => {
    if (!sheet.subjects.some((s) => s.id === activeSubjectId)) {
      setActiveSubjectId(sheet.subjects[0]?.id ?? '');
    }
    if (!rows.some((r) => r.student.id === activeStudentId)) {
      setActiveStudentId(rows[0]?.student.id ?? '');
    }
    setKeypadTarget(null);
  }, [sheet.id, sheet.subjects, rows, activeSubjectId, activeStudentId]);

  const activeSubject = useMemo(
    () => sheet.subjects.find((s) => s.id === activeSubjectId) ?? sheet.subjects[0],
    [sheet.subjects, activeSubjectId]
  );

  const activeStudentRow = useMemo(
    () => rows.find((r) => r.student.id === activeStudentId) ?? rows[0],
    [rows, activeStudentId]
  );

  const activeStudentIdx = useMemo(
    () => rows.findIndex((r) => r.student.id === activeStudentRow?.student.id),
    [rows, activeStudentRow]
  );

  const subjectProgress = useMemo(() => {
    const out: Record<string, number> = {};
    for (const subj of sheet.subjects) {
      out[subj.id] = sheet.students.filter((st) => {
        const v = st.scores[subj.id];
        return v !== null && v !== undefined && !Number.isNaN(v);
      }).length;
    }
    return out;
  }, [sheet.subjects, sheet.students]);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sheet.subjects;
    return sheet.subjects.filter((s) => s.name.toLowerCase().includes(q));
  }, [sheet.subjects, search]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q) {
        const hit =
          r.student.name.toLowerCase().includes(q) ||
          String(r.student.studentNo).includes(q);
        if (!hit) return false;
      }
      if (onlyUnscored && activeSubject) {
        const v = r.student.scores[activeSubject.id];
        return v === null || v === undefined;
      }
      return true;
    });
  }, [rows, search, onlyUnscored, activeSubject]);

  const commitScoreValue = (studentId: string, subjectId: string, numVal: number | null) => {
    if (isLocked) return;
    onUpdateSheet(
      (prev) => ({
        ...prev,
        students: prev.students.map((st) =>
          st.id === studentId
            ? { ...st, scores: { ...st.scores, [subjectId]: numVal } }
            : st
        ),
      }),
      true
    );
  };

  const openKeypad = (studentId: string, subjectId: string) => {
    if (isLocked) return;
    const st = sheet.students.find((s) => s.id === studentId);
    const curr = st?.scores[subjectId];
    setKeypadTarget({ studentId, subjectId });
    setKeypadDraft(curr !== null && curr !== undefined ? formatScore(curr) : '');
    setDraftPristine(true);

    setTimeout(() => {
      const el = document.getElementById(`mobile-card-${studentId}-${subjectId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 65);
  };

  const applyDraft = (nextStr: string) => {
    setKeypadDraft(nextStr);
    setDraftPristine(false);
    if (!keypadTarget) return;
    if (nextStr === '' || nextStr === '.') {
      commitScoreValue(keypadTarget.studentId, keypadTarget.subjectId, null);
      return;
    }
    const parsed = Number(nextStr);
    if (!Number.isNaN(parsed)) {
      commitScoreValue(keypadTarget.studentId, keypadTarget.subjectId, parsed);
    }
  };

  const handleDigitTap = (digit: string) => {
    if (!keypadTarget) return;
    let base = draftPristine ? '' : keypadDraft;
    if (digit === '.') {
      if (base.includes('.')) return;
      base = base === '' ? '0.' : `${base}.`;
    } else {
      if (base === '0') base = digit;
      else if (base.length >= 6) return;
      else base = `${base}${digit}`;
    }
    applyDraft(base);
  };

  const handleBackspace = () => {
    if (!keypadTarget) return;
    const next = draftPristine ? '' : keypadDraft.slice(0, -1);
    applyDraft(next);
  };

  const advanceTarget = (delta: 1 | -1) => {
    if (!keypadTarget) return;
    if (screen === 'subject') {
      const list = filteredRows.length > 0 ? filteredRows : rows;
      const idx = list.findIndex((r) => r.student.id === keypadTarget.studentId);
      const nextRow = list[idx + delta];
      if (nextRow) {
        openKeypad(nextRow.student.id, keypadTarget.subjectId);
      } else {
        setKeypadTarget(null);
      }
    } else {
      const idx = sheet.subjects.findIndex((s) => s.id === keypadTarget.subjectId);
      const nextSubj = sheet.subjects[idx + delta];
      if (nextSubj) {
        openKeypad(keypadTarget.studentId, nextSubj.id);
      } else {
        const nextSt = rows[activeStudentIdx + delta];
        if (nextSt && sheet.subjects[0]) {
          setActiveStudentId(nextSt.student.id);
          openKeypad(nextSt.student.id, sheet.subjects[0].id);
        } else {
          setKeypadTarget(null);
        }
      }
    }
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || !newName.trim()) return;
    const maxNo = sheet.students.reduce((m, s) => Math.max(m, s.studentNo), 0);
    const newId = uid('st');
    onUpdateSheet((prev) => ({
      ...prev,
      students: [
        ...prev.students,
        {
          id: newId,
          studentNo: maxNo + 1,
          name: newName.trim(),
          gender: newGender,
          scores: Object.fromEntries(prev.subjects.map((s) => [s.id, null])),
          excusedAbsences: 0,
          unexcusedAbsences: 0,
          remarks: '',
        },
      ],
    }));
    setNewName('');
    setShowAddStudent(false);
    setActiveStudentId(newId);
  };

  const adjustAttendance = (
    studentId: string,
    field: 'excusedAbsences' | 'unexcusedAbsences',
    delta: number
  ) => {
    if (isLocked) return;
    onUpdateSheet((prev) => ({
      ...prev,
      showAttendanceCols: true,
      students: prev.students.map((st) =>
        st.id === studentId
          ? { ...st, [field]: Math.max(0, (st[field] ?? 0) + delta) }
          : st
      ),
    }));
  };

  const updateStudentMeta = (
    studentId: string,
    patch: Partial<GradeSheet['students'][number]>
  ) => {
    if (isLocked) return;
    onUpdateSheet(
      (prev) => ({
        ...prev,
        students: prev.students.map((st) => (st.id === studentId ? { ...st, ...patch } : st)),
      }),
      true
    );
  };

  const deleteStudentMobile = (studentId: string, name: string) => {
    if (isLocked) return;
    if (!window.confirm(`តើអ្នកចង់លុបសិស្ស «${name || 'គ្មានឈ្មោះ'}» មែនទេ?`)) return;
    onUpdateSheet((prev) => ({
      ...prev,
      students: prev.students.filter((st) => st.id !== studentId),
    }));
    setKeypadTarget(null);
  };

  const keypadStudent = keypadTarget
    ? sheet.students.find((s) => s.id === keypadTarget.studentId)
    : null;
  const keypadSubject = keypadTarget
    ? sheet.subjects.find((s) => s.id === keypadTarget.subjectId)
    : null;
  const keypadMax = keypadSubject?.maxScore ?? 100;
  const keypadValNum = keypadDraft && keypadDraft !== '.' ? Number(keypadDraft) : null;
  const keypadOutOfRange =
    keypadValNum !== null && (keypadValNum < 0 || keypadValNum > keypadMax);

  const quickPresets = useMemo(() => {
    if (keypadMax === 100) return [100, 95, 90, 85, 80, 75, 70, 60, 50];
    if (keypadMax === 50) return [50, 45, 40, 35, 30, 25];
    if (keypadMax === 20) return [20, 18, 16, 15, 12, 10];
    if (keypadMax === 10) return [10, 9, 8, 7, 6, 5];
    return [
      keypadMax,
      Math.round(keypadMax * 0.9),
      Math.round(keypadMax * 0.8),
      Math.round(keypadMax * 0.7),
      Math.round(keypadMax * 0.5),
    ];
  }, [keypadMax]);

  const totalStudents = sheet.students.length;
  const previewAvatars = rows.slice(0, 3);
  const extraCount = Math.max(0, totalStudents - 3);
  const baseClassName = getBaseClassName(sheet);

  return (
    <div
      className={`font-khmer w-full max-w-md mx-auto min-w-0 space-y-4 ${
        keypadTarget ? 'pb-[340px]' : 'pb-24'
      }`}
    >
      {/* ====================================================================
       * SCREEN 1: DRIBBBLE-INSPIRED SUBJECTS HUB (HOME)
       * ==================================================================*/}
      {screen === 'hub' && (
        <>
          {/* Editorial Two-Line Title + Tall Capsule Search Button (Dribbble Screen 2) */}
          <div className="flex items-center justify-between gap-3 px-0.5 pt-1">
            <div className="min-w-0">
              <h1 className="text-[24px] font-extrabold text-[#18181B] leading-[1.2] tracking-tight truncate">
                {baseClassName}
              </h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-[15px] font-bold text-[#3A0B2E]">
                  ខែ {sheet.month} {sheet.year}
                </span>
                {isLocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                    <Lock className="w-2.5 h-2.5" /> ចាក់សោ
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onSwitchToDesktopTable && (
                <button
                  type="button"
                  onClick={onSwitchToDesktopTable}
                  className="hidden sm:inline-flex px-3 py-2 rounded-full bg-white border border-slate-200/80 text-slate-700 text-[11px] font-bold shadow-2xs cursor-pointer"
                >
                  តារាង Excel
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSearchBar((v) => !v)}
                aria-label="ស្វែងរក"
                className={`w-11 h-14 rounded-full border shadow-xs flex items-center justify-center transition cursor-pointer ${
                  showSearchBar
                    ? 'bg-[#18181B] border-[#18181B] text-white'
                    : 'bg-white border-slate-200/90 text-[#18181B] hover:border-pink-300'
                }`}
              >
                {showSearchBar ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Expandable Search Input */}
          {showSearchBar && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ស្វែងរកមុខវិជ្ជា..."
                className="w-full pl-10 pr-9 py-2.5 text-base sm:text-xs rounded-2xl bg-white border border-slate-200 shadow-2xs focus:outline-none focus:border-[#E5007E]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* 2-Column Dribbble Bento Stat Tiles (Students ↗ & Average ↗) */}
          <div className="grid grid-cols-2 gap-3">
            {/* Tile 1: Total Students -> Opens Student-by-Student View */}
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setScreen('student');
              }}
              className="relative overflow-hidden rounded-[24px] p-4 text-left bg-[#FADFE9] active:scale-[0.98] transition cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#C9006E] shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold text-[#3A0B2E] truncate">សិស្សសរុប</span>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <div className="text-[30px] font-extrabold text-[#18181B] leading-none tabular-nums">
                    {summary.totalStudents}
                  </div>
                  <div className="text-[10.5px] font-semibold text-[#6B214A] mt-1">
                    ប្រុស {summary.maleCount} • ស្រី {summary.femaleCount}
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#18181B] shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </button>

            {/* Tile 2: Class Average -> Opens Dribbble Progress Bar Tracker */}
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setScreen('tracker');
              }}
              className="relative overflow-hidden rounded-[24px] p-4 text-left bg-[#FDEAB4] active:scale-[0.98] transition cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-full bg-white shadow-2xs flex items-center justify-center text-amber-600 shrink-0">
                  <Trophy className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold text-amber-950 truncate">មធ្យមភាគ</span>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <div className="text-[30px] font-extrabold text-[#18181B] leading-none tabular-nums">
                    {summary.classAverage !== null ? summary.classAverage.toFixed(1) : '—'}
                  </div>
                  <div className="text-[10.5px] font-semibold text-amber-900 mt-1">
                    អត្រាជាប់ {summary.passRate}%
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full bg-white shadow-2xs flex items-center justify-center text-[#18181B] shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          </div>

          {/* Quick Utility Row: Lock / Audit / Add Student */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="text-xs font-extrabold text-[#18181B]">
              មុខវិជ្ជាបញ្ចូលពិន្ទុ ({sheet.subjects.length})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAudit}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  errorCount > 0
                    ? 'bg-red-100 text-red-700'
                    : warnCount > 0
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {errorCount > 0 || warnCount > 0 ? (
                  <>
                    <AlertTriangle className="w-3 h-3" /> {errorCount + warnCount}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3" /> ស្អាត
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSheet((prev) => ({ ...prev, isLocked: !prev.isLocked }))
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  isLocked
                    ? 'bg-[#18181B] text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                {isLocked ? <Lock className="w-3 h-3" /> : <LockOpen className="w-3 h-3" />}
                {isLocked ? 'ដោះសោ' : 'ចាក់សោ'}
              </button>
              {!isLocked && (
                <button
                  type="button"
                  onClick={() => setShowAddStudent((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E5007E] text-white text-[11px] font-bold shadow-2xs cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" /> +សិស្ស
                </button>
              )}
            </div>
          </div>

          {/* Inline Add Student Card */}
          {showAddStudent && !isLocked && (
            <form
              onSubmit={handleAddStudentSubmit}
              className="bg-white border border-pink-200 rounded-[24px] p-4 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-extrabold text-[#3A0B2E]">
                <span>បន្ថែមសិស្សថ្មីក្នុងថ្នាក់ {baseClassName}</span>
                <button type="button" onClick={() => setShowAddStudent(false)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <input
                type="text"
                required
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="វាយឈ្មោះសិស្ស (ឧ. Sok Dara)..."
                className="w-full px-3.5 py-2.5 text-base rounded-2xl bg-[#F7F7FA] border border-slate-200 focus:outline-none focus:border-[#E5007E]"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(['M', 'F'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setNewGender(g)}
                      className={`px-4 py-2 rounded-full text-xs font-bold border cursor-pointer ${
                        newGender === g
                          ? 'bg-[#18181B] text-white border-[#18181B]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {g === 'M' ? 'ប្រុស (M)' : 'ស្រី (F)'}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#E5007E] text-white text-xs font-bold cursor-pointer"
                >
                  បន្ថែម
                </button>
              </div>
            </form>
          )}

          {/* Dribbble Pastel Subject Cards Stack (Exact Screen 2 Card DNA!) */}
          <div className="space-y-3">
            {filteredSubjects.map((subj, idx) => {
              const palette = PASTEL_CARDS[idx % PASTEL_CARDS.length];
              const IconComp = getSubjectIcon(subj.name, idx);
              const doneCount = subjectProgress[subj.id] ?? 0;
              const doneAll = totalStudents > 0 && doneCount === totalStudents;
              const subjAvg = summary.subjectAverages[subj.id];

              return (
                <div
                  key={subj.id}
                  onClick={() => {
                    setActiveSubjectId(subj.id);
                    setSearch('');
                    setOnlyUnscored(false);
                    setScreen('subject');
                  }}
                  style={{ backgroundColor: palette.bg }}
                  className="relative overflow-hidden rounded-[26px] p-4 active:scale-[0.985] transition cursor-pointer"
                >
                  <CardWatermarkSvg />

                  {/* Top Row: Circular Icon Badge + White Rating/Avg Pill */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span
                      className="w-10 h-10 rounded-full bg-white shadow-2xs flex items-center justify-center shrink-0"
                      style={{ color: palette.iconColor }}
                    >
                      <IconComp className="w-[18px] h-[18px]" />
                    </span>

                    <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white shadow-2xs text-xs font-extrabold text-[#18181B] tabular-nums">
                      {doneAll ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                      )}
                      <span>
                        {subjAvg !== null && subjAvg !== undefined
                          ? subjAvg.toFixed(1)
                          : `${doneCount}/${totalStudents}`}
                      </span>
                    </div>
                  </div>

                  {/* Middle: Category Subtitle + Bold Subject Title */}
                  <div className="relative z-10 mt-3.5">
                    <div className="text-[11px] font-semibold text-slate-600">
                      {sheet.subjectGroupTitle} • ពេញ {subj.maxScore}
                      {subj.weight !== 1 ? ` • ×${subj.weight}` : ''}
                    </div>
                    <h3 className="text-[17px] font-extrabold text-[#18181B] leading-snug mt-0.5">
                      {subj.name}
                    </h3>
                  </div>

                  {/* Bottom Row: Overlapping Student Avatars + "N+" Counter + White Circular Arrow Button */}
                  <div className="relative z-10 mt-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center -space-x-2">
                        {previewAvatars.map((r, aIdx) => (
                          <span
                            key={r.student.id}
                            className={`w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-extrabold ${
                              AVATAR_TONES[aIdx % AVATAR_TONES.length]
                            }`}
                          >
                            {getInitials(r.student.name)}
                          </span>
                        ))}
                        {extraCount > 0 && (
                          <span
                            style={{ backgroundColor: palette.chipBg }}
                            className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-extrabold text-[#18181B] tabular-nums"
                          >
                            {extraCount}+
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-slate-700 tabular-nums">
                        វាយរួច {doneCount}/{totalStudents}
                      </span>
                    </div>

                    <span className="w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center text-[#18181B] shrink-0">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ====================================================================
       * SCREEN 2: SUBJECT SPEED-GRADER (DRIBBBLE DRILL-DOWN + THUMB KEYPAD)
       * ==================================================================*/}
      {screen === 'subject' && activeSubject && (
        <>
          {/* Clean iOS Drill-Down Header (Circular ← Back + Title + Filter) */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setKeypadTarget(null);
                setScreen('hub');
              }}
              className="w-10 h-10 rounded-full bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center text-[#18181B] shrink-0 cursor-pointer"
              aria-label="ត្រឡប់ក្រោយ"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0 flex-1 text-center">
              <div className="text-sm font-extrabold text-[#18181B] truncate">
                {activeSubject.name}
              </div>
              <div className="text-[11px] font-semibold text-slate-500">
                ពេញ {activeSubject.maxScore} • វាយរួច {subjectProgress[activeSubject.id] ?? 0}/
                {totalStudents} នាក់
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOnlyUnscored((v) => !v)}
              className={`px-3 h-10 rounded-full text-[11px] font-bold border shadow-2xs shrink-0 cursor-pointer ${
                onlyUnscored
                  ? 'bg-[#18181B] text-white border-[#18181B]'
                  : 'bg-white text-slate-700 border-slate-200/90'
              }`}
            >
              ខ្វះពិន្ទុ
            </button>
          </div>

          {/* Quick Horizontal Subject Switcher Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {sheet.subjects.map((subj) => {
              const sel = subj.id === activeSubject.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => {
                    setActiveSubjectId(subj.id);
                    setKeypadTarget(null);
                  }}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    sel
                      ? 'bg-[#18181B] text-white shadow-xs'
                      : 'bg-white border border-slate-200/90 text-slate-600'
                  }`}
                >
                  {subj.name}
                </button>
              );
            })}
          </div>

          {/* Search Student */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកឈ្មោះសិស្ស..."
              className="w-full pl-10 pr-9 py-2.5 text-base sm:text-xs rounded-2xl bg-white border border-slate-200/90 focus:outline-none focus:border-[#E5007E]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Student Score Cards */}
          <div className="space-y-2.5">
            {filteredRows.map((row, idx) => {
              const st = row.student;
              const val = st.scores[activeSubject.id];
              const isFocused =
                keypadTarget?.studentId === st.id &&
                keypadTarget?.subjectId === activeSubject.id;
              const isInvalid =
                val !== null &&
                val !== undefined &&
                (val < 0 || val > activeSubject.maxScore);

              return (
                <div
                  key={st.id}
                  id={`mobile-card-${st.id}-${activeSubject.id}`}
                  className={`rounded-[22px] p-3 flex items-center justify-between gap-3 transition border ${
                    isFocused
                      ? 'bg-[#FADFE9]/65 border-[#E5007E] shadow-sm'
                      : 'bg-white border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStudentId(st.id);
                      setKeypadTarget(null);
                      setScreen('student');
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-xs font-extrabold ${
                        row.rank === 1
                          ? 'bg-[#FDEAB4] text-amber-900'
                          : row.rank === 2
                            ? 'bg-[#E3D8F5] text-purple-900'
                            : row.rank === 3
                              ? 'bg-[#FDE2D1] text-orange-900'
                              : AVATAR_TONES[idx % AVATAR_TONES.length]
                      }`}
                    >
                      {row.rank !== null && row.rank <= 3 ? (
                        <Trophy className="w-4 h-4" />
                      ) : (
                        st.studentNo
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#18181B] truncate">
                        {st.name || `សិស្ស #${st.studentNo}`}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                        <span className="font-semibold">
                          {st.gender === 'M' ? 'ប្រុស' : st.gender === 'F' ? 'ស្រី' : '—'}
                        </span>
                        <span>•</span>
                        <span className="tabular-nums">
                          មធ្យម <strong className="text-[#18181B]">{formatAvg(row.average)}</strong>
                        </span>
                        {row.grade !== '—' && (
                          <span
                            className="px-1.5 rounded-full text-[10px] font-extrabold text-white"
                            style={{ backgroundColor: row.gradeColorHex }}
                          >
                            {row.grade}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => openKeypad(st.id, activeSubject.id)}
                    className={`w-[78px] h-11 rounded-2xl text-base font-extrabold tabular-nums flex items-center justify-center shrink-0 transition cursor-pointer disabled:opacity-60 ${
                      isFocused
                        ? 'bg-[#18181B] text-white shadow-md'
                        : isInvalid
                          ? 'bg-red-100 text-red-700 ring-2 ring-red-400'
                          : val !== null && val !== undefined
                            ? 'bg-[#F7F7FA] text-[#18181B] border border-slate-200 active:scale-95'
                            : 'bg-[#FDEAB4]/70 text-amber-900 border border-dashed border-amber-400 active:scale-95'
                    }`}
                  >
                    {val !== null && val !== undefined ? formatScore(val) : '—'}
                  </button>
                </div>
              );
            })}

            {filteredRows.length === 0 && (
              <div className="bg-white rounded-[24px] p-8 text-center text-xs text-slate-400 border border-slate-200/80">
                {onlyUnscored
                  ? '🎉 សិស្សទាំងអស់ត្រូវបានបញ្ចូលពិន្ទុមុខវិជ្ជានេះរួចរាល់ហើយ!'
                  : 'រកមិនឃើញសិស្សដែលស្វែងរកទេ'}
              </div>
            )}
          </div>
        </>
      )}

      {/* ====================================================================
       * SCREEN 3: DRIBBBLE VISUAL PROGRESS TRACKER (DIAGONAL-HATCHED CAPSULES!)
       * Exact homage to Dribbble Screen 3 ("Learning Time Tracker")!
       * ==================================================================*/}
      {screen === 'tracker' && (
        <>
          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={() => setScreen('hub')}
              className="w-10 h-10 rounded-full bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center text-[#18181B] cursor-pointer"
              aria-label="ត្រឡប់ក្រោយ"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 rounded-full bg-white border border-slate-200/90 text-xs font-bold text-[#3A0B2E]">
              {baseClassName} • {sheet.month}
            </span>
          </div>

          <h2 className="text-[24px] font-extrabold text-[#18181B] leading-[1.2] px-0.5">
            វឌ្ឍនភាពពិន្ទុ
            <br />
            តាមមុខវិជ្ជា
          </h2>

          {/* 2-Column Bento Stat Tiles (Passed + Highest Score) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[24px] p-4 bg-[#D8ECE6]">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-teal-700">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold text-teal-950">ជាប់មធ្យមភាគ</span>
              </div>
              <div className="mt-3 flex items-end justify-between">
                <span className="text-[28px] font-extrabold text-[#18181B] leading-none tabular-nums">
                  {summary.passedCount}
                </span>
                <span className="text-xs font-bold text-teal-900">{summary.passRate}%</span>
              </div>
            </div>

            <div className="rounded-[24px] p-4 bg-[#FDEAB4]">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-amber-600">
                  <Award className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold text-amber-950">ពិន្ទុខ្ពស់បំផុត</span>
              </div>
              <div className="mt-3 flex items-end justify-between">
                <span className="text-[28px] font-extrabold text-[#18181B] leading-none tabular-nums">
                  {summary.highestAverage !== null ? summary.highestAverage.toFixed(1) : '—'}
                </span>
                <span className="text-xs font-bold text-amber-900">Top 1</span>
              </div>
            </div>
          </div>

          {/* Signature Dribbble Soft-Lavender Diagonal-Hatched Capsule Bar Chart */}
          <div className="rounded-[28px] bg-[#E5DCF5] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-[#3A0B2E]">
                  <Sparkles className="w-4 h-4 text-[#E5007E]" />
                </span>
                <span className="text-sm font-extrabold text-[#18181B]">មធ្យមភាគតាមមុខវិជ្ជា</span>
              </div>
              <span className="text-[11px] font-bold text-[#3A0B2E]">ចុចលើសសរដើម្បីវាយពិន្ទុ</span>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-1 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {sheet.subjects.map((subj, idx) => {
                const avg = summary.subjectAverages[subj.id];
                const pct =
                  avg !== null && avg !== undefined && subj.maxScore > 0
                    ? Math.min(100, Math.max(18, Math.round((avg / subj.maxScore) * 100)))
                    : 18;
                const fillColors = ['#F7D982', '#C5B0EC', '#C4E4DA', '#F5BBD5'];
                const barBg = fillColors[idx % fillColors.length];
                const doneCnt = subjectProgress[subj.id] ?? 0;

                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => {
                      setActiveSubjectId(subj.id);
                      setScreen('subject');
                    }}
                    className="flex flex-col items-center shrink-0 w-[92px] cursor-pointer group"
                  >
                    {/* Hatched Vertical Capsule Track */}
                    <div className="w-full h-[185px] rounded-[32px] bg-hatch-track p-1.5 flex flex-col justify-end relative overflow-hidden border border-white/80">
                      <div
                        style={{ height: `${pct}%`, backgroundColor: barBg }}
                        className="w-full rounded-[26px] flex flex-col items-center justify-start pt-2 px-1 transition-all duration-300 relative"
                      >
                        {/* Floating Charcoal Pill Score Badge (EXACT Dribbble signature!) */}
                        <span className="px-2.5 py-0.5 rounded-full bg-[#18181B] text-white text-[11px] font-extrabold tabular-nums shadow-xs">
                          {avg !== null && avg !== undefined ? Math.round(avg) : '—'}
                        </span>
                        <span className="text-[10px] font-bold text-[#18181B]/80 mt-1.5 tabular-nums">
                          {doneCnt}/{totalStudents} នាក់
                        </span>
                      </div>
                    </div>

                    <span className="mt-2 text-[11px] font-extrabold text-[#18181B] text-center leading-tight line-clamp-2">
                      {subj.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ====================================================================
       * SCREEN 4: FULL STUDENT DETAIL CARD (ALL SUBJECTS + ATTENDANCE + REMARK)
       * ==================================================================*/}
      {screen === 'student' && activeStudentRow && (
        <>
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setKeypadTarget(null);
                setScreen('hub');
              }}
              className="w-10 h-10 rounded-full bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center text-[#18181B] shrink-0 cursor-pointer"
              aria-label="ត្រឡប់ក្រោយ"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-white border border-slate-200/90 rounded-full p-1 shadow-2xs">
              <button
                type="button"
                disabled={activeStudentIdx <= 0}
                onClick={() => {
                  const prev = rows[activeStudentIdx - 1];
                  if (prev) {
                    setActiveStudentId(prev.student.id);
                    setKeypadTarget(null);
                  }
                }}
                className="w-8 h-8 rounded-full bg-slate-100 disabled:opacity-35 flex items-center justify-center text-[#18181B] shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <select
                value={activeStudentRow.student.id}
                onChange={(e) => {
                  setActiveStudentId(e.target.value);
                  setKeypadTarget(null);
                }}
                className="flex-1 min-w-0 text-center text-sm font-extrabold text-[#18181B] bg-transparent focus:outline-none truncate"
              >
                {rows.map((r, i) => (
                  <option key={r.student.id} value={r.student.id}>
                    {i + 1}. {r.student.name || `សិស្ស #${r.student.studentNo}`}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={activeStudentIdx >= rows.length - 1}
                onClick={() => {
                  const next = rows[activeStudentIdx + 1];
                  if (next) {
                    setActiveStudentId(next.student.id);
                    setKeypadTarget(null);
                  }
                }}
                className="w-8 h-8 rounded-full bg-slate-100 disabled:opacity-35 flex items-center justify-center text-[#18181B] shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Student Pastel Hero Summary Card */}
          <div className="relative overflow-hidden rounded-[26px] bg-[#E3D8F5] p-4 space-y-3">
            <CardWatermarkSvg />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-lg font-extrabold text-[#18181B] truncate">
                  {activeStudentRow.student.name || 'គ្មានឈ្មោះ'}
                </div>
                <div className="text-xs font-semibold text-[#3A0B2E]">
                  ល.រ {activeStudentRow.student.studentNo} •{' '}
                  {activeStudentRow.student.gender === 'M'
                    ? 'ប្រុស'
                    : activeStudentRow.student.gender === 'F'
                      ? 'ស្រី'
                      : 'មិនទាន់ដាក់ភេទ'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenStudentCard(activeStudentRow.student.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#18181B] text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                <IdCard className="w-3.5 h-3.5 text-[#F5C04A]" />
                ប័ណ្ណពិន្ទុ
              </button>
            </div>

            <div className="relative z-10 grid grid-cols-4 gap-2 text-center bg-white/85 rounded-2xl p-2.5">
              <div>
                <div className="text-[10px] text-slate-500">ពិន្ទុសរុប</div>
                <div className="text-sm font-extrabold text-[#18181B] tabular-nums">
                  {activeStudentRow.total !== null ? formatScore(activeStudentRow.total) : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">មធ្យមភាគ</div>
                <div className="text-sm font-extrabold text-[#E5007E] tabular-nums">
                  {formatAvg(activeStudentRow.average)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">ចំណាត់ថ្នាក់</div>
                <div className="text-sm font-extrabold text-[#18181B] tabular-nums">
                  {activeStudentRow.rank ? `#${activeStudentRow.rank}` : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">និទ្ទេស</div>
                <div
                  className="text-sm font-extrabold"
                  style={{ color: activeStudentRow.gradeColorHex }}
                >
                  {activeStudentRow.grade}
                </div>
              </div>
            </div>
          </div>

          {/* All Subjects Score List */}
          <div className="bg-white rounded-[24px] border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-2xs">
            {sheet.subjects.map((subj) => {
              const val = activeStudentRow.student.scores[subj.id];
              const isFocused =
                keypadTarget?.studentId === activeStudentRow.student.id &&
                keypadTarget?.subjectId === subj.id;
              const isInvalid =
                val !== null && val !== undefined && (val < 0 || val > subj.maxScore);

              return (
                <div
                  key={subj.id}
                  id={`mobile-card-${activeStudentRow.student.id}-${subj.id}`}
                  className={`px-4 py-3 flex items-center justify-between gap-3 ${
                    isFocused ? 'bg-[#FADFE9]/55' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[#18181B] truncate">
                      {subj.name}
                    </div>
                    <div className="text-[11px] text-slate-400">ពេញ {subj.maxScore}</div>
                  </div>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => openKeypad(activeStudentRow.student.id, subj.id)}
                    className={`w-[78px] h-11 rounded-2xl text-base font-extrabold tabular-nums shrink-0 cursor-pointer disabled:opacity-60 ${
                      isFocused
                        ? 'bg-[#18181B] text-white'
                        : isInvalid
                          ? 'bg-red-100 text-red-700 ring-2 ring-red-400'
                          : val !== null && val !== undefined
                            ? 'bg-[#F7F7FA] text-[#18181B] border border-slate-200'
                            : 'bg-[#FDEAB4]/70 text-amber-900 border border-dashed border-amber-400'
                    }`}
                  >
                    {val !== null && val !== undefined ? formatScore(val) : '—'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Attendance Steppers + Teacher Remark */}
          <div className="bg-white rounded-[24px] border border-slate-200/80 p-4 space-y-3 shadow-2xs">
            <div className="text-xs font-extrabold text-[#18181B] flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4 text-[#E5007E]" />
              វត្តមាន និងមតិយោបល់គ្រូ
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#FDEAB4]/65 p-3 text-center">
                <div className="text-[11px] font-bold text-amber-950 mb-1.5">មានច្បាប់ (ថ្ងៃ)</div>
                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      adjustAttendance(activeStudentRow.student.id, 'excusedAbsences', -1)
                    }
                    className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#18181B] shadow-2xs disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-lg font-extrabold tabular-nums text-[#18181B] min-w-[22px]">
                    {activeStudentRow.student.excusedAbsences ?? 0}
                  </span>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      adjustAttendance(activeStudentRow.student.id, 'excusedAbsences', 1)
                    }
                    className="w-8 h-8 rounded-full bg-[#18181B] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FADFE9]/75 p-3 text-center">
                <div className="text-[11px] font-bold text-[#6B1551] mb-1.5">អត់ច្បាប់ (ថ្ងៃ)</div>
                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      adjustAttendance(activeStudentRow.student.id, 'unexcusedAbsences', -1)
                    }
                    className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#18181B] shadow-2xs disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-lg font-extrabold tabular-nums text-[#18181B] min-w-[22px]">
                    {activeStudentRow.student.unexcusedAbsences ?? 0}
                  </span>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      adjustAttendance(activeStudentRow.student.id, 'unexcusedAbsences', 1)
                    }
                    className="w-8 h-8 rounded-full bg-[#E5007E] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <input
              type="text"
              disabled={isLocked}
              value={activeStudentRow.student.remarks}
              onChange={(e) =>
                updateStudentMeta(activeStudentRow.student.id, { remarks: e.target.value })
              }
              placeholder="សរសេរមតិយោបល់គ្រូ (ឧ. ឧស្សាហ៍ព្យាយាម)..."
              className="w-full px-3.5 py-2.5 text-base sm:text-xs rounded-2xl border border-slate-200 bg-[#F7F7FA] focus:bg-white focus:outline-none focus:border-[#E5007E]"
            />

            {!isLocked && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(['M', 'F'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() =>
                        updateStudentMeta(activeStudentRow.student.id, { gender: g })
                      }
                      className={`px-3.5 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                        activeStudentRow.student.gender === g
                          ? 'bg-[#18181B] text-white border-[#18181B]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {g === 'M' ? 'ប្រុស' : 'ស្រី'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    deleteStudentMobile(
                      activeStudentRow.student.id,
                      activeStudentRow.student.name
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> លុប
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* ====================================================================
       * DRIBBBLE-STYLED CUSTOM THUMB NUMERIC KEYPAD (FLOATING BOTTOM SHEET)
       * ==================================================================*/}
      {keypadTarget && keypadStudent && keypadSubject && !isLocked && (
        <div
          className="fixed inset-x-0 bottom-0 z-50 bg-white border-t border-slate-200 shadow-[0_-14px_40px_rgba(24,24,27,0.18)] rounded-t-[32px] px-4 pt-3.5 pb-[max(14px,env(safe-area-inset-bottom))] max-w-md mx-auto"
          role="dialog"
          aria-label="ក្តារចុចបញ្ចូលពិន្ទុ"
        >
          <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-2.5" />

          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[#18181B] truncate">
                {keypadStudent.studentNo}. {keypadStudent.name || 'គ្មានឈ្មោះ'}
              </div>
              <div className="text-[11px] font-semibold text-slate-500 truncate">
                {keypadSubject.name} • ពេញ {keypadMax}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                className={`min-w-[80px] px-3.5 py-1 rounded-full text-center text-xl font-extrabold tabular-nums ${
                  keypadOutOfRange
                    ? 'bg-red-600 text-white'
                    : 'bg-[#18181B] text-white'
                }`}
              >
                {keypadDraft || '—'}
              </div>
              <button
                type="button"
                onClick={() => setKeypadTarget(null)}
                className="w-9 h-9 rounded-full bg-[#F7F7FA] text-slate-500 flex items-center justify-center cursor-pointer"
                aria-label="បិទ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {keypadOutOfRange && (
            <div className="text-[11px] font-bold text-red-600 mt-1 text-center">
              ⚠️ ពិន្ទុលើសកំណត់ (0 – {keypadMax})
            </div>
          )}

          {/* Soft Pastel Quick Score Chips */}
          <div className="flex gap-1.5 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {quickPresets.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => applyDraft(String(p))}
                className="shrink-0 px-3.5 py-1 rounded-full bg-[#F7F7FA] active:bg-[#FADFE9] text-[#18181B] text-xs font-extrabold tabular-nums border border-slate-200/80 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Rounded Calculator Pad */}
          <div className="grid grid-cols-4 gap-2">
            {['7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigitTap(d)}
                className="h-12 rounded-2xl bg-[#F7F7FA] active:bg-slate-200 text-xl font-extrabold text-[#18181B] tabular-nums cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={handleBackspace}
              className="h-12 rounded-2xl bg-[#E3D8F5]/70 active:bg-[#E3D8F5] flex items-center justify-center text-[#3A0B2E] cursor-pointer"
              aria-label="លុប"
            >
              <Delete className="w-5 h-5" />
            </button>

            {['4', '5', '6'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigitTap(d)}
                className="h-12 rounded-2xl bg-[#F7F7FA] active:bg-slate-200 text-xl font-extrabold text-[#18181B] tabular-nums cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => applyDraft('')}
              className="h-12 rounded-2xl bg-[#FDEAB4]/85 active:bg-[#FDEAB4] text-xs font-extrabold text-amber-950 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Eraser className="w-4 h-4" />
              សម្អាត
            </button>

            {['1', '2', '3'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigitTap(d)}
                className="h-12 rounded-2xl bg-[#F7F7FA] active:bg-slate-200 text-xl font-extrabold text-[#18181B] tabular-nums cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => advanceTarget(-1)}
              className="h-12 rounded-2xl bg-[#D8ECE6]/80 active:bg-[#D8ECE6] text-xs font-extrabold text-teal-950 cursor-pointer"
            >
              ↑ មុន
            </button>

            <button
              type="button"
              onClick={() => handleDigitTap('0')}
              className="h-12 rounded-2xl bg-[#F7F7FA] active:bg-slate-200 text-xl font-extrabold text-[#18181B] tabular-nums cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => handleDigitTap('.')}
              className="h-12 rounded-2xl bg-[#F7F7FA] active:bg-slate-200 text-2xl font-extrabold text-[#18181B] cursor-pointer"
            >
              .
            </button>
            <button
              type="button"
              onClick={() => advanceTarget(1)}
              className="col-span-2 h-12 rounded-full bg-[#18181B] active:bg-[#E5007E] text-white text-sm font-extrabold shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{screen === 'subject' ? 'សិស្សបន្ទាប់' : 'មុខវិជ្ជាបន្ទាប់'}</span>
              <ArrowDown className="w-4 h-4 text-[#F5C04A]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
