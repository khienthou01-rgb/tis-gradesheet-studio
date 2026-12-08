import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownAZ,
  ArrowDown01,
  Award,
  CalendarCheck,
  CheckCircle2,
  ClipboardPaste,
  Eraser,
  Hash,
  IdCard,
  Lock,
  LockOpen,
  Plus,
  Redo2,
  Search,
  Settings2,
  Trash2,
  Trophy,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import type {
  AuditIssue,
  ComputedStudentResult,
  ExamType,
  Gender,
  GradeSheet,
  SheetSummary,
  TermCode,
} from '../types/gradebook';
import {
  formatAvg,
  formatScore,
  getSheetTerm,
  KHMER_MONTHS,
  TERM_LIST,
  uid,
} from '../utils/calculations';

interface ScoreEditorGridProps {
  sheet: GradeSheet;
  rows: ComputedStudentResult[];
  summary: SheetSummary;
  issues: AuditIssue[];
  canUndo: boolean;
  canRedo: boolean;
  highlightedStudentId?: string | null;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateSheet: (updater: (prev: GradeSheet) => GradeSheet, coalesce?: boolean) => void;
  onOpenSubjectSettings: () => void;
  onOpenImport: () => void;
  onOpenAudit: () => void;
  onOpenStudentCard: (studentId: string) => void;
}

export const ScoreEditorGrid: React.FC<ScoreEditorGridProps> = ({
  sheet,
  rows,
  summary,
  issues,
  canUndo,
  canRedo,
  highlightedStudentId,
  onUndo,
  onRedo,
  onUpdateSheet,
  onOpenSubjectSettings,
  onOpenImport,
  onOpenAudit,
  onOpenStudentCard,
}) => {
  const [searchStudent, setSearchStudent] = useState('');
  const tableRef = useRef<HTMLTableElement>(null);

  const filteredRows = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.student.name.toLowerCase().includes(q) ||
        String(r.student.studentNo).includes(q) ||
        r.grade.toLowerCase() === q
    );
  }, [rows, searchStudent]);

  const isLocked = Boolean(sheet.isLocked);
  const showAttendance = Boolean(sheet.showAttendanceCols);

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warning').length;

  const updateStudentField = (
    studentId: string,
    field: 'name' | 'gender' | 'remarks' | 'studentNo' | 'excusedAbsences' | 'unexcusedAbsences',
    value: string | number
  ) => {
    if (isLocked) return;
    onUpdateSheet(
      (prev) => ({
        ...prev,
        students: prev.students.map((st) =>
          st.id === studentId ? { ...st, [field]: value } : st
        ),
      }),
      field !== 'gender'
    );
  };

  const updateScore = (studentId: string, subjectId: string, raw: string) => {
    if (isLocked) return;
    const trimmed = raw.trim();
    const numVal = trimmed === '' ? null : Number(trimmed);
    if (trimmed !== '' && Number.isNaN(numVal)) return;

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

  const toggleLockSheet = () => {
    onUpdateSheet((prev) => ({
      ...prev,
      isLocked: !prev.isLocked,
    }));
  };

  const toggleAttendanceCols = () => {
    onUpdateSheet((prev) => ({
      ...prev,
      showAttendanceCols: !prev.showAttendanceCols,
    }));
  };

  const cycleGender = (studentId: string, current: Gender) => {
    const next: Gender = current === 'M' ? 'F' : current === 'F' ? '' : 'M';
    updateStudentField(studentId, 'gender', next);
  };

  const addStudents = (count: number) => {
    onUpdateSheet((prev) => {
      const maxNo = prev.students.reduce((m, s) => Math.max(m, s.studentNo), 0);
      const newRows = Array.from({ length: count }, (_, idx) => ({
        id: uid('st'),
        studentNo: maxNo + idx + 1,
        name: '',
        gender: '' as Gender,
        scores: Object.fromEntries(prev.subjects.map((s) => [s.id, null])),
        remarks: '',
      }));
      return { ...prev, students: [...prev.students, ...newRows] };
    });
  };

  const deleteStudent = (studentId: string) => {
    onUpdateSheet((prev) => ({
      ...prev,
      students: prev.students.filter((st) => st.id !== studentId),
    }));
  };

  const sortByRank = () => {
    const rankMap = new Map(rows.map((r) => [r.student.id, r]));
    onUpdateSheet((prev) => ({
      ...prev,
      students: [...prev.students].sort((a, b) => {
        const ra = rankMap.get(a.id);
        const rb = rankMap.get(b.id);
        const avgA = ra?.average ?? -1;
        const avgB = rb?.average ?? -1;
        if (Math.abs(avgB - avgA) > 0.0001) return avgB - avgA;
        return a.name.localeCompare(b.name);
      }),
    }));
  };

  const sortByName = () => {
    onUpdateSheet((prev) => ({
      ...prev,
      students: [...prev.students].sort((a, b) => a.name.localeCompare(b.name)),
    }));
  };

  const sortByStudentNo = () => {
    onUpdateSheet((prev) => ({
      ...prev,
      students: [...prev.students].sort((a, b) => a.studentNo - b.studentNo),
    }));
  };

  const clearAllScores = () => {
    if (!window.confirm(`តើអ្នកចង់លុបពិន្ទុទាំងអស់ក្នុងថ្នាក់ «${sheet.tabName}» (រក្សាឈ្មោះសិស្សទុក) មែនទេ?`)) {
      return;
    }
    onUpdateSheet((prev) => ({
      ...prev,
      students: prev.students.map((st) => ({
        ...st,
        scores: Object.fromEntries(prev.subjects.map((s) => [s.id, null])),
      })),
    }));
  };

  const renumberSequential = () => {
    onUpdateSheet((prev) => ({
      ...prev,
      students: prev.students.map((st, idx) => ({ ...st, studentNo: idx + 1 })),
    }));
  };

  // Excel-like Arrow / Enter keyboard navigation between grid inputs
  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    colIndex: number
  ) => {
    const move = (r: number, c: number) => {
      const target = tableRef.current?.querySelector<HTMLInputElement>(
        `input[data-row="${r}"][data-col="${c}"]`
      );
      if (target) {
        e.preventDefault();
        target.focus();
        target.select();
      }
    };

    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      move(rowIndex + 1, colIndex);
    } else if (e.key === 'ArrowUp') {
      move(rowIndex - 1, colIndex);
    } else if (e.key === 'ArrowRight' && e.currentTarget.selectionStart === e.currentTarget.value.length) {
      move(rowIndex, colIndex + 1);
    } else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
      move(rowIndex, colIndex - 1);
    }
  };

  // Multi-cell Excel paste directly into score cells!
  const handleScorePaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    startRowIdx: number,
    startSubjIdx: number
  ) => {
    const text = e.clipboardData.getData('text');
    if (!text.includes('\t') && !text.includes('\n')) return; // let normal single-cell paste work
    e.preventDefault();

    const pastedRows = text
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .split('\n')
      .filter((line) => line.length > 0)
      .map((line) => line.split('\t'));

    const visibleIds = filteredRows.map((r) => r.student.id);

    onUpdateSheet((prev) => {
      const stMap = new Map(prev.students.map((s) => [s.id, { ...s, scores: { ...s.scores } }]));
      pastedRows.forEach((cols, rOffset) => {
        const targetId = visibleIds[startRowIdx + rOffset];
        if (!targetId) return;
        const st = stMap.get(targetId);
        if (!st) return;

        cols.forEach((cellVal, cOffset) => {
          const subj = prev.subjects[startSubjIdx + cOffset];
          if (!subj) return;
          const cleaned = cellVal.trim();
          if (cleaned === '') {
            st.scores[subj.id] = null;
          } else {
            const n = Number(cleaned);
            if (!Number.isNaN(n)) st.scores[subj.id] = n;
          }
        });
      });

      return {
        ...prev,
        students: prev.students.map((s) => stMap.get(s.id) ?? s),
      };
    });
  };

  const rankBadge = (rank: number | null) => {
    if (rank === null) return <span className="text-slate-300">—</span>;
    if (rank === 1)
      return (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-extrabold text-xs">
          1
        </span>
      );
    if (rank === 2)
      return (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-200 text-slate-700 border border-slate-300 font-extrabold text-xs">
          2
        </span>
      );
    if (rank === 3)
      return (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-800 border border-orange-300 font-extrabold text-xs">
          3
        </span>
      );
    return <span className="font-semibold text-slate-700 tabular-nums">{rank}</span>;
  };

  return (
    <div className="space-y-4">
      {/* Compact Metadata & KPI Strip */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* Editable Sheet Metadata Card */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <div className="grid grid-cols-2 sm:grid-cols-7 gap-2.5 font-khmer">
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                ថ្នាក់ (Grade / Class)
              </label>
              <input
                type="text"
                value={sheet.gradeLevel}
                onChange={(e) =>
                  onUpdateSheet((prev) => ({
                    ...prev,
                    gradeLevel: e.target.value,
                    tabName: `${e.target.value} (${prev.month})`,
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                វគ្គ (Term)
              </label>
              <select
                value={getSheetTerm(sheet)}
                onChange={(e) =>
                  onUpdateSheet((prev) => ({ ...prev, term: e.target.value as TermCode }))
                }
                className="w-full px-2 py-1.5 text-xs font-bold rounded-lg border border-pink-200 bg-pink-50/50 text-[#3A0B2E] focus:outline-none focus:border-[#E5007E]"
              >
                {TERM_LIST.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                ប្រភេទប្រឡង
              </label>
              <select
                value={sheet.examType}
                onChange={(e) =>
                  onUpdateSheet((prev) => ({ ...prev, examType: e.target.value as ExamType }))
                }
                className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E5007E]"
              >
                <option value="ប្រចាំខែ">ប្រចាំខែ</option>
                <option value="ប្រឡងបញ្ចប់ Term">ប្រឡងបញ្ចប់ Term</option>
                <option value="ឆមាសទី ១">ឆមាសទី ១</option>
                <option value="ឆមាសទី ២">ឆមាសទី ២</option>
                <option value="ប្រចាំឆ្នាំ">ប្រចាំឆ្នាំ</option>
                <option value="ផ្សេងៗ">ផ្សេងៗ</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                ខែ (ចំណងជើង)
              </label>
              <select
                value={sheet.month}
                onChange={(e) => {
                  const m = e.target.value;
                  onUpdateSheet((prev) => ({
                    ...prev,
                    month: m,
                    resultMonth: m,
                    tabName: `${prev.gradeLevel} (${m})`,
                    printConfig: { ...prev.printConfig, signatureMonth: m },
                  }));
                }}
                className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E5007E]"
              >
                {KHMER_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">ឆ្នាំ</label>
              <input
                type="text"
                value={sheet.year}
                onChange={(e) =>
                  onUpdateSheet((prev) => ({
                    ...prev,
                    year: e.target.value,
                    printConfig: { ...prev.printConfig, signatureYear: e.target.value },
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 tabular-nums focus:outline-none focus:border-[#E5007E]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                របៀបគិតមធ្យមភាគ
              </label>
              <select
                value={sheet.averageMode}
                onChange={(e) =>
                  onUpdateSheet((prev) => ({
                    ...prev,
                    averageMode: e.target.value as GradeSheet['averageMode'],
                  }))
                }
                className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E5007E]"
              >
                <option value="scored-only">តាមមុខវិជ្ជាមានពិន្ទុ</option>
                <option value="all-subjects">តាមមុខវិជ្ជាទាំងអស់</option>
              </select>
            </div>
          </div>
        </div>

        {/* Live Summary KPI Card */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs grid grid-cols-3 gap-2 items-center font-khmer">
          <div className="text-center px-2 border-r border-slate-100">
            <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
              <Users className="w-3 h-3 text-[#E5007E]" /> សិស្សសរុប
            </div>
            <div className="text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
              {summary.totalStudents}
            </div>
            <div className="text-[10px] text-slate-500">
              ប្រុស {summary.maleCount} • ស្រី {summary.femaleCount}
            </div>
          </div>

          <div className="text-center px-2 border-r border-slate-100">
            <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
              <Award className="w-3 h-3 text-amber-500" /> មធ្យមភាគថ្នាក់
            </div>
            <div className="text-lg font-extrabold text-[#3A0B2E] tabular-nums mt-0.5">
              {formatAvg(summary.classAverage)}
            </div>
            <div className="text-[10px] text-slate-500">
              ខ្ពស់បំផុត {formatAvg(summary.highestAverage)}
            </div>
          </div>

          <div className="text-center px-2">
            <div className="text-[11px] text-slate-500">ជាប់ / ធ្លាក់</div>
            <div className="text-lg font-extrabold text-emerald-600 tabular-nums mt-0.5">
              {summary.passedCount}
              <span className="text-slate-300 mx-0.5">/</span>
              <span className={summary.failedCount > 0 ? 'text-red-600' : 'text-slate-400'}>
                {summary.failedCount}
              </span>
            </div>
            <div className="text-[10px] text-slate-500">អត្រាជាប់ {summary.passRate}%</div>
          </div>
        </div>
      </div>

      {/* Locked Protection Banner */}
      {isLocked && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 font-khmer text-xs text-amber-950">
          <div className="flex items-center gap-2 font-semibold">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              តារាងខែ <strong>{sheet.month}</strong> នេះត្រូវបានចាក់សោការពារការច្រឡំកែពិន្ទុ ឬលុបទិន្នន័យ។
            </span>
          </div>
          <button
            type="button"
            onClick={toggleLockSheet}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
          >
            <LockOpen className="w-3.5 h-3.5" />
            ដោះសោដើម្បីកែប្រែ
          </button>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-3.5 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2 font-khmer">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isLocked}
            onClick={() => addStudents(1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E5007E] hover:bg-[#c8006e] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            បន្ថែមសិស្ស
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={() => addStudents(5)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 disabled:opacity-40 text-[#3A0B2E] text-xs font-semibold border border-pink-200 cursor-pointer"
          >
            +៥ ជួរ
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={onOpenSubjectSettings}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 disabled:opacity-40 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#E5007E]" />
            មុខវិជ្ជា & និទ្ទេស
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 disabled:opacity-40 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Paste ពី Excel
          </button>
          <button
            type="button"
            onClick={toggleAttendanceCols}
            title="បង្ហាញ ឬលាក់ជួរកត់ត្រាអវត្តមាន (មានច្បាប់ / អត់ច្បាប់)"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
              showAttendance
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5 text-sky-600" />
            វត្តមាន
          </button>
          <button
            type="button"
            onClick={toggleLockSheet}
            title={
              isLocked
                ? 'ដោះសោតារាងនេះដើម្បីកែប្រែ'
                : 'ចាក់សោតារាងខែនេះក្រោយបញ្ចូលពិន្ទុរួច ការពារច្រឡំកែ'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
              isLocked
                ? 'bg-amber-500 border-amber-600 text-white hover:bg-amber-600'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-300'
            }`}
          >
            {isLocked ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5 text-amber-600" />}
            {isLocked ? 'បានចាក់សោ' : 'ចាក់សោខែនេះ'}
          </button>

          <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

          <button
            type="button"
            disabled={isLocked}
            onClick={sortByRank}
            title="តម្រៀបសិស្សតាមចំណាត់ថ្នាក់ពីលេខ ១ ដល់ចុង"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 disabled:opacity-40 border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            តម្រៀបតាមចំណាត់ថ្នាក់
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={sortByName}
            title="តម្រៀបសិស្សតាមអក្ខរក្រម A-Z"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <ArrowDownAZ className="w-3.5 h-3.5 text-slate-500" />
            A-Z
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={sortByStudentNo}
            title="តម្រៀបតាមលេខរៀង ល.រ (១ → ចុង)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <ArrowDown01 className="w-3.5 h-3.5 text-slate-500" />
            ល.រ
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={renumberSequential}
            title="រៀបលេខរៀង ល.រ ពី 1 ដល់ចុងដោយស្វ័យប្រវត្តិ"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
          >
            <Hash className="w-3.5 h-3.5 text-slate-500" />
            រៀប ល.រ (1..N)
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={clearAllScores}
            title="លុបពិន្ទុទាំងអស់ក្នុងថ្នាក់នេះ (រក្សាឈ្មោះសិស្ស)"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white hover:bg-red-50 disabled:opacity-40 border border-slate-200 hover:border-red-200 text-slate-600 hover:text-red-600 text-xs font-medium cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            សម្អាតពិន្ទុ
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Search student */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              placeholder="ស្វែងរកសិស្ស..."
              className="w-36 sm:w-44 pl-8 pr-7 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
            {searchStudent && (
              <button
                type="button"
                onClick={() => setSearchStudent('')}
                title="សម្អាតការស្វែងរក"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Undo / Redo */}
          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="ត្រឡប់ក្រោយ (Undo)"
              className="p-1.5 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5 text-slate-700" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="ធ្វើឡើងវិញ (Redo)"
              className="p-1.5 hover:bg-slate-100 disabled:opacity-35 border-l border-slate-200 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5 text-slate-700" />
            </button>
          </div>

          {/* Audit Pill */}
          <button
            type="button"
            onClick={onOpenAudit}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
              errorCount > 0
                ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                : warnCount > 0
                  ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            {errorCount > 0 || warnCount > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                ពិនិត្យ ({errorCount + warnCount})
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                ស្អាតល្អ
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Excel-Grade Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table ref={tableRef} className="w-full border-collapse text-xs">
            <thead>
              {/* Group Header Row */}
              <tr className="bg-[#3A0B2E] text-white font-khmer">
                <th rowSpan={2} className="w-12 px-2 py-2.5 text-center border-r border-white/15">
                  ល.រ
                </th>
                <th
                  rowSpan={2}
                  className="min-w-[155px] px-2.5 py-2.5 text-left border-r border-white/15"
                >
                  គោត្តនាម និង នាម
                </th>
                <th rowSpan={2} className="w-12 px-1.5 py-2.5 text-center border-r border-white/15">
                  ភេទ
                </th>
                <th
                  colSpan={Math.max(sheet.subjects.length, 1)}
                  className="px-2 py-2 text-center border-r border-white/15 border-b border-white/15 bg-[#531242]"
                >
                  {sheet.subjectGroupTitle}
                </th>
                <th
                  colSpan={4}
                  className="px-2 py-2 text-center border-r border-white/15 border-b border-white/15 bg-[#8E145A]"
                >
                  លទ្ធផល (ស្វ័យប្រវត្តិ)
                </th>
                {showAttendance && (
                  <th
                    colSpan={2}
                    className="px-2 py-2 text-center border-r border-white/15 border-b border-white/15 bg-sky-900"
                  >
                    អវត្តមាន (ថ្ងៃ)
                  </th>
                )}
                <th rowSpan={2} className="min-w-[90px] px-2 py-2.5 text-center border-r border-white/15">
                  ផ្សេងៗ
                </th>
                <th rowSpan={2} className="w-16 px-1.5 py-2.5 text-center">
                  សកម្មភាព
                </th>
              </tr>

              {/* Sub-header Row */}
              <tr className="bg-pink-50/90 text-[#3A0B2E] font-bold border-b border-slate-200 font-khmer">
                {sheet.subjects.map((subj) => (
                  <th
                    key={subj.id}
                    className="min-w-[74px] px-1.5 py-2 text-center border-r border-slate-200 leading-snug text-[11px]"
                  >
                    <div>{subj.name || 'គ្មានឈ្មោះ'}</div>
                    <div className="text-[9.5px] font-normal text-slate-500">
                      /{subj.maxScore}
                      {subj.weight !== 1 ? ` • ×${subj.weight}` : ''}
                    </div>
                  </th>
                ))}
                <th className="w-16 px-1.5 py-2 text-center border-r border-slate-200 bg-amber-50/90 text-amber-950 text-[11px]">
                  ពិន្ទុសរុប
                </th>
                <th className="w-16 px-1.5 py-2 text-center border-r border-slate-200 bg-amber-50/90 text-amber-950 text-[11px]">
                  មធ្យមភាគ
                </th>
                <th className="w-16 px-1.5 py-2 text-center border-r border-slate-200 bg-amber-50/90 text-amber-950 text-[11px]">
                  ចំណាត់ថ្នាក់
                </th>
                <th className="w-14 px-1.5 py-2 text-center border-r border-slate-200 bg-amber-50/90 text-amber-950 text-[11px]">
                  និទ្ទេស
                </th>
                {showAttendance && (
                  <>
                    <th className="w-14 px-1 py-2 text-center border-r border-slate-200 bg-sky-50 text-sky-900 text-[10.5px]">
                      ច្បាប់
                    </th>
                    <th className="w-14 px-1 py-2 text-center border-r border-slate-200 bg-sky-50 text-red-700 text-[10.5px]">
                      អត់ច្បាប់
                    </th>
                  </>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row, rowIdx) => {
                const st = row.student;
                const isPartial = row.scoredSubjectCount > 0 && !row.isComplete;
                const isHighlighted = highlightedStudentId === st.id;

                return (
                  <tr
                    key={st.id}
                    id={`student-row-${st.id}`}
                    className={`group transition-colors hover:bg-pink-50/35 ${
                      isHighlighted
                        ? 'animate-row-flash ring-2 ring-inset ring-[#E5007E]'
                        : row.rank !== null && row.rank <= 3
                          ? 'bg-amber-50/25'
                          : ''
                    }`}
                  >
                    {/* Student No */}
                    <td className="px-1 py-1 border-r border-slate-100 text-center">
                      <input
                        type="number"
                        disabled={isLocked}
                        data-row={rowIdx}
                        data-col={0}
                        value={st.studentNo}
                        onWheel={(e) => e.currentTarget.blur()}
                        onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 0)}
                        onChange={(e) =>
                          updateStudentField(st.id, 'studentNo', Number(e.target.value) || 0)
                        }
                        className="w-10 text-center py-1 rounded bg-transparent hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-500/30 font-semibold text-slate-600 tabular-nums disabled:opacity-65"
                      />
                    </td>

                    {/* Name */}
                    <td className="px-1.5 py-1 border-r border-slate-100">
                      <input
                        type="text"
                        disabled={isLocked}
                        data-row={rowIdx}
                        data-col={1}
                        value={st.name}
                        placeholder="បញ្ចូលឈ្មោះសិស្ស..."
                        onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 1)}
                        onChange={(e) => updateStudentField(st.id, 'name', e.target.value)}
                        className="w-full px-2 py-1 rounded bg-transparent hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-500/30 font-semibold text-slate-900 disabled:opacity-75"
                      />
                    </td>

                    {/* Gender Quick Toggle */}
                    <td className="px-1 py-1 border-r border-slate-100 text-center">
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => cycleGender(st.id, st.gender)}
                        title="ចុចដើម្បីប្តូរភេទ (M / F)"
                        className={`w-9 py-1 rounded-md text-xs font-bold transition cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
                          st.gender === 'M'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100'
                            : st.gender === 'F'
                              ? 'bg-pink-50 text-[#E5007E] border border-pink-200 hover:bg-pink-100'
                              : 'bg-amber-50 text-amber-600 border border-dashed border-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        {st.gender || '—'}
                      </button>
                    </td>

                    {/* Dynamic Subject Score Cells */}
                    {sheet.subjects.map((subj, sIdx) => {
                      const val = st.scores[subj.id];
                      const isInvalid =
                        val !== null && val !== undefined && (val < 0 || val > subj.maxScore);
                      const isMissingInPartial = isPartial && (val === null || val === undefined);

                      return (
                        <td
                          key={subj.id}
                          className={`px-1 py-1 border-r border-slate-100 text-center ${
                            isInvalid
                              ? 'bg-red-50'
                              : isMissingInPartial
                                ? 'bg-amber-50/70'
                                : ''
                          }`}
                        >
                          <input
                            type="number"
                            step="any"
                            min={0}
                            disabled={isLocked}
                            title={
                              isInvalid
                                ? `ពិន្ទុលើសកំណត់! គួរនៅចន្លោះ 0 ដល់ ${subj.maxScore}`
                                : `${subj.name} (ពិន្ទុអតិបរមា ${subj.maxScore})`
                            }
                            data-row={rowIdx}
                            data-col={2 + sIdx}
                            value={val === null || val === undefined ? '' : val}
                            placeholder="—"
                            onWheel={(e) => e.currentTarget.blur()}
                            onKeyDown={(e) => handleCellKeyDown(e, rowIdx, 2 + sIdx)}
                            onPaste={(e) => {
                              if (!isLocked) handleScorePaste(e, rowIdx, sIdx);
                            }}
                            onChange={(e) => updateScore(st.id, subj.id, e.target.value)}
                            className={`w-full max-w-[78px] mx-auto text-center py-1 rounded tabular-nums font-medium transition focus:outline-none focus:ring-2 disabled:opacity-75 ${
                              isInvalid
                                ? 'bg-red-100 text-red-700 ring-1 ring-red-400 focus:ring-red-400'
                                : 'bg-transparent hover:bg-white focus:bg-white focus:ring-pink-500/30 text-slate-800'
                            }`}
                          />
                        </td>
                      );
                    })}

                    {/* Auto-Calculated Total */}
                    <td className="px-2 py-1.5 border-r border-slate-100 text-center font-bold text-slate-800 bg-amber-50/25 tabular-nums">
                      {row.total !== null ? formatScore(row.total) : '—'}
                    </td>

                    {/* Auto-Calculated Average */}
                    <td className="px-2 py-1.5 border-r border-slate-100 text-center font-extrabold text-[#3A0B2E] bg-amber-50/25 tabular-nums">
                      {row.average !== null ? formatAvg(row.average) : '—'}
                    </td>

                    {/* Auto-Calculated Rank */}
                    <td className="px-2 py-1.5 border-r border-slate-100 text-center bg-amber-50/25">
                      {rankBadge(row.rank)}
                    </td>

                    {/* Auto-Calculated Grade */}
                    <td className="px-2 py-1.5 border-r border-slate-100 text-center bg-amber-50/25">
                      {row.average !== null ? (
                        <span
                          className="inline-flex items-center justify-center min-w-[26px] px-1.5 py-0.5 rounded-md text-xs font-extrabold text-white shadow-2xs"
                          style={{ backgroundColor: row.gradeColorHex }}
                          title={row.gradeLabelKh}
                        >
                          {row.grade}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>

                    {/* Optional Attendance Cells (Excused / Unexcused) */}
                    {showAttendance && (
                      <>
                        <td className="px-1 py-1 border-r border-slate-100 text-center bg-sky-50/20">
                          <input
                            type="number"
                            min={0}
                            disabled={isLocked}
                            value={st.excusedAbsences ?? 0}
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) =>
                              updateStudentField(
                                st.id,
                                'excusedAbsences',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-11 text-center py-1 rounded bg-transparent hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400/40 font-semibold text-amber-700 tabular-nums disabled:opacity-60"
                          />
                        </td>
                        <td className="px-1 py-1 border-r border-slate-100 text-center bg-sky-50/20">
                          <input
                            type="number"
                            min={0}
                            disabled={isLocked}
                            value={st.unexcusedAbsences ?? 0}
                            onWheel={(e) => e.currentTarget.blur()}
                            onChange={(e) =>
                              updateStudentField(
                                st.id,
                                'unexcusedAbsences',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            className="w-11 text-center py-1 rounded bg-transparent hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-400/40 font-semibold text-red-600 tabular-nums disabled:opacity-60"
                          />
                        </td>
                      </>
                    )}

                    {/* Remarks */}
                    <td className="px-1.5 py-1 border-r border-slate-100">
                      <input
                        type="text"
                        disabled={isLocked}
                        data-row={rowIdx}
                        data-col={2 + sheet.subjects.length}
                        value={st.remarks}
                        placeholder="..."
                        onKeyDown={(e) =>
                          handleCellKeyDown(e, rowIdx, 2 + sheet.subjects.length)
                        }
                        onChange={(e) => updateStudentField(st.id, 'remarks', e.target.value)}
                        className="w-full px-1.5 py-1 rounded bg-transparent hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-500/30 text-slate-600 font-khmer disabled:opacity-60"
                      />
                    </td>

                    {/* Row Actions */}
                    <td className="px-1.5 py-1 text-center">
                      <div className="flex items-center justify-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenStudentCard(st.id)}
                          title="មើលប័ណ្ណពិន្ទុសិស្សនេះ (Report Card)"
                          className="p-1.5 rounded-md text-slate-400 hover:text-[#E5007E] hover:bg-pink-50 cursor-pointer"
                        >
                          <IdCard className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() => deleteStudent(st.id)}
                          title="លុបជួរសិស្សនេះ"
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {/* Subject Averages Footer Row */}
              <tr className="bg-slate-50 font-bold text-slate-700 border-t-2 border-slate-200 font-khmer">
                <td colSpan={3} className="px-3 py-2.5 text-right border-r border-slate-200 text-[11px]">
                  មធ្យមភាគតាមមុខវិជ្ជានីមួយៗ៖
                </td>
                {sheet.subjects.map((subj) => (
                  <td
                    key={subj.id}
                    className="px-2 py-2.5 text-center border-r border-slate-200 tabular-nums text-[#3A0B2E]"
                  >
                    {formatAvg(summary.subjectAverages[subj.id])}
                  </td>
                ))}
                <td className="px-2 py-2.5 text-center border-r border-slate-200 text-slate-400">—</td>
                <td className="px-2 py-2.5 text-center border-r border-slate-200 tabular-nums text-[#E5007E] font-extrabold">
                  {formatAvg(summary.classAverage)}
                </td>
                <td colSpan={showAttendance ? 6 : 4} className="px-3 py-2.5 text-[11px] text-slate-500 font-normal">
                  គន្លឹះ៖ ប្រើ <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-[10px]">Enter</kbd> ឬ <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-[10px]">Arrow Keys</kbd> ដើម្បីផ្លាស់ទីដូច Excel • អាច Copy ពី Excel មក <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-[10px]">Ctrl+V</kbd> ផ្ទាល់បាន!
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
