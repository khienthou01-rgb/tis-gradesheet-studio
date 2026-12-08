import React, { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Lock,
  Printer,
  RotateCcw,
  Search,
  TableProperties,
  UserCheck,
  UserMinus,
  UserX,
} from 'lucide-react';
import type {
  AttendanceStatus,
  DailyAttendanceRecord,
  GradeSheet,
} from '../types/gradebook';
import {
  ATTENDANCE_STATUS_META,
  computeStudentAttendanceStats,
  getBaseClassName,
  getSheetTerm,
  syncDailyAttendanceToSheet,
  TERM_META,
} from '../utils/calculations';

interface AttendanceViewProps {
  sheet: GradeSheet;
  onUpdateSheet: (updater: (prev: GradeSheet) => GradeSheet) => void;
  onNotify?: (msg: string) => void;
}

type AttendanceSubView = 'daily' | 'register';
type DailyFilter = 'all' | 'absent-late' | 'unmarked';

const KHMER_WEEKDAYS = [
  'អាទិត្យ',
  'ចន្ទ',
  'អង្គារ',
  'ពុធ',
  'ព្រហស្បតិ៍',
  'សុក្រ',
  'សៅរ៍',
];

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftIsoDate(iso: string, deltaDays: number): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return getTodayIsoDate();
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatKhmerDateLabel(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  const wd = KHMER_WEEKDAYS[dt.getDay()] || '';
  const dd = String(parts[2]).padStart(2, '0');
  const mm = String(parts[1]).padStart(2, '0');
  return `ថ្ងៃ${wd} ទី ${dd}/${mm}/${parts[0]}`;
}

function formatShortDayHeader(iso: string): { day: string; month: string; wd: string } {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3) return { day: iso, month: '', wd: '' };
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  const wdShort = ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស'][dt.getDay()] || '';
  return {
    day: String(parts[2]).padStart(2, '0'),
    month: String(parts[1]).padStart(2, '0'),
    wd: wdShort,
  };
}

const STATUS_CYCLE: Array<AttendanceStatus | null> = ['P', 'E', 'U', 'L', null];

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  sheet,
  onUpdateSheet,
  onNotify,
}) => {
  const [subView, setSubView] = useState<AttendanceSubView>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayIsoDate());
  const [search, setSearch] = useState('');
  const [dailyFilter, setDailyFilter] = useState<DailyFilter>('all');

  const isLocked = Boolean(sheet.isLocked);
  const dailyMap = sheet.dailyAttendance ?? {};
  const todayRecords = dailyMap[selectedDate] ?? {};
  const termCode = getSheetTerm(sheet);
  const termMeta = TERM_META[termCode];
  const className = getBaseClassName(sheet);

  // All dates that have at least 1 attendance entry, sorted chronologically
  const recordedDates = useMemo(() => {
    return Object.keys(dailyMap)
      .filter((d) => Object.keys(dailyMap[d] || {}).length > 0)
      .sort();
  }, [dailyMap]);

  // Daily summary counts for the selected date
  const dailyStats = useMemo(() => {
    let present = 0;
    let excused = 0;
    let unexcused = 0;
    let late = 0;
    let unmarked = 0;

    for (const st of sheet.students) {
      const rec = todayRecords[st.id];
      if (!rec) {
        unmarked += 1;
      } else if (rec.status === 'P') {
        present += 1;
      } else if (rec.status === 'E') {
        excused += 1;
      } else if (rec.status === 'U') {
        unexcused += 1;
      } else if (rec.status === 'L') {
        late += 1;
      }
    }

    const total = sheet.students.length;
    const marked = total - unmarked;
    const rate = marked > 0 ? Math.round(((present + late) / marked) * 100) : null;
    return { total, present, excused, unexcused, late, unmarked, marked, rate };
  }, [sheet.students, todayRecords]);

  // Per-student overall stats across all recorded dates in this sheet
  const studentStatsMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeStudentAttendanceStats>>();
    for (const st of sheet.students) {
      map.set(st.id, computeStudentAttendanceStats(sheet.dailyAttendance, st.id));
    }
    return map;
  }, [sheet.students, sheet.dailyAttendance]);

  // Filtered student list for Daily Roll Call
  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sheet.students.filter((st) => {
      if (q) {
        const matchName = st.name.toLowerCase().includes(q);
        const matchNo = String(st.studentNo).includes(q);
        if (!matchName && !matchNo) return false;
      }
      const rec = todayRecords[st.id];
      if (dailyFilter === 'absent-late') {
        return rec && (rec.status === 'E' || rec.status === 'U' || rec.status === 'L');
      }
      if (dailyFilter === 'unmarked') {
        return !rec;
      }
      return true;
    });
  }, [sheet.students, search, dailyFilter, todayRecords]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus | null, dateKey = selectedDate) => {
    if (isLocked) return;
    onUpdateSheet((prev) => {
      const prevMap = prev.dailyAttendance ?? {};
      const prevDay = { ...(prevMap[dateKey] ?? {}) };
      if (status === null) {
        delete prevDay[studentId];
      } else {
        const prevRec = prevDay[studentId];
        prevDay[studentId] = {
          status,
          note: status === 'P' ? undefined : prevRec?.note,
        };
      }
      const nextMap = { ...prevMap };
      if (Object.keys(prevDay).length === 0) {
        delete nextMap[dateKey];
      } else {
        nextMap[dateKey] = prevDay;
      }
      return syncDailyAttendanceToSheet(prev, nextMap);
    });
  };

  const setStudentNote = (studentId: string, note: string) => {
    if (isLocked) return;
    onUpdateSheet((prev) => {
      const prevMap = prev.dailyAttendance ?? {};
      const prevDay = { ...(prevMap[selectedDate] ?? {}) };
      const existing = prevDay[studentId];
      if (!existing) return prev;
      prevDay[studentId] = {
        ...existing,
        note: note || undefined,
      };
      return {
        ...prev,
        dailyAttendance: {
          ...prevMap,
          [selectedDate]: prevDay,
        },
      };
    });
  };

  const handleMarkAllPresent = () => {
    if (isLocked || sheet.students.length === 0) return;
    onUpdateSheet((prev) => {
      const prevMap = prev.dailyAttendance ?? {};
      const nextDay: Record<string, DailyAttendanceRecord> = { ...(prevMap[selectedDate] ?? {}) };
      for (const st of prev.students) {
        nextDay[st.id] = { status: 'P' };
      }
      const nextMap = { ...prevMap, [selectedDate]: nextDay };
      return syncDailyAttendanceToSheet(prev, nextMap);
    });
    onNotify?.(`បានដាក់វត្តមានសិស្សទាំង ${sheet.students.length} នាក់ សម្រាប់ថ្ងៃ ${selectedDate}!`);
  };

  const handleClearDate = () => {
    if (isLocked) return;
    if (!dailyMap[selectedDate] || Object.keys(dailyMap[selectedDate]).length === 0) return;
    if (!window.confirm(`សម្អាតទិន្នន័យវត្តមានសម្រាប់ ${formatKhmerDateLabel(selectedDate)} មែនទេ?`)) {
      return;
    }
    onUpdateSheet((prev) => {
      const nextMap = { ...(prev.dailyAttendance ?? {}) };
      delete nextMap[selectedDate];
      return syncDailyAttendanceToSheet(prev, nextMap);
    });
    onNotify?.(`បានសម្អាតវត្តមានថ្ងៃ ${selectedDate} រួចរាល់!`);
  };

  const cycleCellStatus = (dateKey: string, studentId: string) => {
    if (isLocked) return;
    const current = dailyMap[dateKey]?.[studentId]?.status ?? null;
    const idx = STATUS_CYCLE.indexOf(current);
    const nextStatus = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    setStudentStatus(studentId, nextStatus, dateKey);
  };

  const exportAttendanceCsv = () => {
    const dates = recordedDates.length > 0 ? recordedDates : [selectedDate];
    const headers = [
      'ល.រ',
      'គោត្តនាម និង នាម',
      'ភេទ',
      ...dates,
      'វត្តមាន (P)',
      'មានច្បាប់ (E)',
      'អត់ច្បាប់ (U)',
      'មកយឺត (L)',
      'ភាគរយវត្តមាន (%)',
    ];
    const esc = (v: string | number) => {
      const s = String(v);
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const lines = [
      headers.map(esc).join(','),
      ...sheet.students.map((st) => {
        const stats = studentStatsMap.get(st.id) ?? {
          present: 0,
          excused: 0,
          unexcused: 0,
          late: 0,
          markedDays: 0,
          attendanceRate: null,
        };
        return [
          st.studentNo,
          st.name || `សិស្ស #${st.studentNo}`,
          st.gender,
          ...dates.map((d) => dailyMap[d]?.[st.id]?.status ?? ''),
          stats.present,
          stats.excused,
          stats.unexcused,
          stats.late,
          stats.attendanceRate !== null ? `${stats.attendanceRate}%` : '',
        ]
          .map(esc)
          .join(',');
      }),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TIS_Attendance_${className}_${termCode}_${sheet.month}_${sheet.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('បានទាញយកឯកសារ CSV វត្តមានរួចរាល់!');
  };

  const schoolParts = sheet.schoolName.split(' - ');
  const schoolNameKh = schoolParts[0]?.trim() || 'សាលាអន្តរជាតិ ធានស៊ីន';
  const schoolNameEn = schoolParts[1]?.trim() || 'TIAN XIN INTERNATIONAL SCHOOL';

  return (
    <div className="print-wrapper space-y-4 font-khmer">
      <style>{`@media print { @page { size: A4 landscape; margin: 0; } }`}</style>

      {/* Top Header & Sub-View Switcher (No-Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold text-[#3A0B2E] flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-[#E5007E]" />
                ប្រព័ន្ធស្រង់វត្តមានសិស្សប្រចាំថ្ងៃ — {className}
              </h2>
              <span
                className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${termMeta.badgeClass}`}
              >
                {termCode}
              </span>
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                ខែ {sheet.month} {sheet.year}
              </span>
              {isLocked && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  <Lock className="w-3 h-3" />
                  បានចាក់សោ
                </span>
              )}
            </div>
            <p className="text-[11.5px] text-slate-500 mt-0.5">
              ចំនួនអវត្តមាន (មានច្បាប់ / អត់ច្បាប់) ត្រូវបានបូកសរុបបញ្ចូលក្នុងតារាងពិន្ទុ ប័ណ្ណពិន្ទុ និងតារាងបូកសរុប Term ដោយស្វ័យប្រវត្តិ!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Sub-view Switcher */}
            <div className="grid grid-cols-2 sm:inline-flex items-center bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setSubView('daily')}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                  subView === 'daily'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5 text-[#E5007E] shrink-0" />
                <span className="truncate">ស្រង់ប្រចាំថ្ងៃ</span>
              </button>
              <button
                type="button"
                onClick={() => setSubView('register')}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                  subView === 'register'
                    ? 'bg-white text-[#3A0B2E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TableProperties className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">តារាងខែ ({recordedDates.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={exportAttendanceCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV វត្តមាន
            </button>

            <button
              type="button"
              onClick={() => {
                setSubView('register');
                setTimeout(() => window.print(), 120);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#E5007E] hover:bg-[#c8006e] text-white text-xs font-bold shadow-sm shadow-pink-500/20 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              បោះពុម្ព A4
            </button>
          </div>
        </div>

        {/* Recorded Dates Quick Ribbon */}
        {recordedDates.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1">
              ថ្ងៃដែលបានស្រង់ ({recordedDates.length})៖
            </span>
            {recordedDates.map((d) => {
              const active = d === selectedDate;
              const info = formatShortDayHeader(d);
              const dayObj = dailyMap[d] ?? {};
              const absCount = Object.values(dayObj).filter(
                (r) => r.status === 'E' || r.status === 'U'
              ).length;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d);
                    setSubView('daily');
                  }}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-[#3A0B2E] text-white border-[#3A0B2E]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-pink-300 hover:bg-pink-50/50'
                  }`}
                >
                  <span>
                    {info.day}/{info.month}
                  </span>
                  {absCount > 0 && (
                    <span
                      className={`text-[9.5px] px-1 rounded-full ${
                        active ? 'bg-pink-500 text-white' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      -{absCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ====================================================================
       * SUB-VIEW 1: DAILY ROLL CALL (Fast 1-Tap Phone & Desktop UX)
       * ==================================================================== */}
      {subView === 'daily' && (
        <div className="no-print space-y-3">
          {/* Date Picker + Bulk Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Date Navigation */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="ថ្ងៃមុន"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#3A0B2E] focus:outline-none focus:border-[#E5007E]"
                />
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title="ថ្ងៃបន្ទាប់"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(getTodayIsoDate())}
                  className="px-2.5 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[#E5007E] text-xs font-bold cursor-pointer"
                >
                  ថ្ងៃនេះ
                </button>
                <span className="text-xs font-bold text-slate-700 ml-1">
                  {formatKhmerDateLabel(selectedDate)}
                </span>
              </div>

              {/* 1-Tap Bulk Actions */}
              {!isLocked && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleMarkAllPresent}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4" />
                    ដាក់វត្តមានទាំងអស់ ({sheet.students.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleClearDate}
                    disabled={dailyStats.marked === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40 text-slate-600 text-xs font-bold cursor-pointer"
                    title="សម្អាតវត្តមានថ្ងៃនេះ"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    សម្អាត
                  </button>
                </div>
              )}
            </div>

            {/* Daily Summary KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 flex items-center justify-between">
                <div>
                  <div className="text-[10.5px] font-bold text-emerald-700">វត្តមាន (P)</div>
                  <div className="text-lg font-extrabold text-emerald-800 tabular-nums">
                    {dailyStats.present}
                  </div>
                </div>
                <UserCheck className="w-5 h-5 text-emerald-500" />
              </div>
              <div className="rounded-xl bg-sky-50 border border-sky-200/80 px-3 py-2 flex items-center justify-between">
                <div>
                  <div className="text-[10.5px] font-bold text-sky-700">មានច្បាប់ (E)</div>
                  <div className="text-lg font-extrabold text-sky-800 tabular-nums">
                    {dailyStats.excused}
                  </div>
                </div>
                <UserMinus className="w-5 h-5 text-sky-500" />
              </div>
              <div className="rounded-xl bg-rose-50 border border-rose-200/80 px-3 py-2 flex items-center justify-between">
                <div>
                  <div className="text-[10.5px] font-bold text-rose-700">អត់ច្បាប់ (U)</div>
                  <div className="text-lg font-extrabold text-rose-800 tabular-nums">
                    {dailyStats.unexcused}
                  </div>
                </div>
                <UserX className="w-5 h-5 text-rose-500" />
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-2 flex items-center justify-between">
                <div>
                  <div className="text-[10.5px] font-bold text-amber-700">មកយឺត (L)</div>
                  <div className="text-lg font-extrabold text-amber-800 tabular-nums">
                    {dailyStats.late}
                  </div>
                </div>
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl bg-pink-50 border border-pink-200/80 px-3 py-2 flex items-center justify-between">
                <div>
                  <div className="text-[10.5px] font-bold text-[#C91E73]">ភាគរយវត្តមាន</div>
                  <div className="text-lg font-extrabold text-[#3A0B2E] tabular-nums">
                    {dailyStats.rate !== null ? `${dailyStats.rate}%` : '—'}
                  </div>
                </div>
                <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                  {dailyStats.marked}/{dailyStats.total}
                </span>
              </div>
            </div>

            {/* Search & Filter Row */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ស្វែងរកឈ្មោះ ឬ លេខរៀងសិស្ស..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-[#E5007E]"
                />
              </div>
              <div className="inline-flex items-center gap-1">
                {(
                  [
                    ['all', `ទាំងអស់ (${sheet.students.length})`],
                    [
                      'absent-late',
                      `អវត្តមាន/យឺត (${dailyStats.excused + dailyStats.unexcused + dailyStats.late})`,
                    ],
                    ['unmarked', `មិនទាន់ស្រង់ (${dailyStats.unmarked})`],
                  ] as Array<[DailyFilter, string]>
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDailyFilter(k)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                      dailyFilter === k
                        ? 'bg-[#3A0B2E] text-white border-[#3A0B2E]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Student Daily Roll-Call List */}
          <div className="space-y-2">
            {filteredStudents.map((st) => {
              const rec = todayRecords[st.id];
              const status = rec?.status ?? null;
              const stats = studentStatsMap.get(st.id);

              return (
                <div
                  key={st.id}
                  className={`bg-white rounded-2xl border p-3 sm:px-4 sm:py-3 shadow-2xs transition ${
                    status === 'U'
                      ? 'border-rose-200 bg-rose-50/20'
                      : status === 'E'
                        ? 'border-sky-200 bg-sky-50/20'
                        : status === 'L'
                          ? 'border-amber-200 bg-amber-50/20'
                          : status === 'P'
                            ? 'border-emerald-200/80'
                            : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    {/* Student Info */}
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-slate-100 text-[#3A0B2E] text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                        {st.studentNo}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {st.name || `សិស្ស #${st.studentNo}`}
                          </span>
                          {st.gender && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                st.gender === 'F'
                                  ? 'bg-pink-50 text-[#E5007E]'
                                  : 'bg-blue-50 text-blue-700'
                              }`}
                            >
                              {st.gender === 'F' ? 'ស្រី' : 'ប្រុស'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap mt-0.5 tabular-nums">
                          <span>ខែនេះ៖</span>
                          <span className="text-emerald-700 font-semibold">
                            វត្តមាន {stats?.present ?? 0}
                          </span>
                          <span className="text-sky-700 font-semibold">
                            ច្បាប់ {stats?.excused ?? 0}
                          </span>
                          <span className="text-rose-700 font-semibold">
                            អត់ច្បាប់ {stats?.unexcused ?? 0}
                          </span>
                          <span className="text-amber-700 font-semibold">
                            យឺត {stats?.late ?? 0}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 4-Button 1-Tap Status Selector */}
                    <div className="grid grid-cols-4 gap-1 sm:gap-1.5 shrink-0">
                      {(['P', 'E', 'U', 'L'] as AttendanceStatus[]).map((code) => {
                        const meta = ATTENDANCE_STATUS_META[code];
                        const isSelected = status === code;
                        return (
                          <button
                            key={code}
                            type="button"
                            disabled={isLocked}
                            onClick={() =>
                              setStudentStatus(st.id, isSelected ? null : code)
                            }
                            className={`px-1.5 sm:px-2.5 py-2 rounded-xl text-[10.5px] sm:text-xs font-bold border transition cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                              isSelected
                                ? meta.pillActiveClass
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {meta.labelKh}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Reason Note for Excused / Unexcused / Late */}
                  {status && status !== 'P' && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-500 shrink-0">
                        មូលហេតុ/ចំណាំ៖
                      </span>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={rec?.note ?? ''}
                        onChange={(e) => setStudentNote(st.id, e.target.value)}
                        placeholder="ឧ. ឈឺ, គ្រួសារមានធុរៈ, មកយឺត ១០ នាទី..."
                        className="flex-1 px-2.5 py-1 text-xs rounded-lg bg-white border border-slate-200 focus:outline-none focus:border-[#E5007E]"
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {filteredStudents.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
                មិនមានសិស្សត្រូវនឹងលក្ខខណ្ឌស្វែងរកឡើយ។
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
       * SUB-VIEW 2: MONTHLY ATTENDANCE REGISTER & A4 PRINTABLE SHEET
       * ==================================================================== */}
      <div
        className={`${
          subView === 'register' ? 'block' : 'hidden print:block'
        } print-page bg-white rounded-2xl print:rounded-none border border-slate-200 print:border-0 shadow-2xs print:shadow-none p-4 sm:p-6 print:p-[10mm] overflow-x-auto`}
      >
        {/* Official School Header for Print & Preview */}
        <div className="flex items-start justify-between gap-4 pb-3 mb-3 border-b-2 border-[#3A0B2E]">
          <div className="flex items-center gap-3">
            <img
              src="/tis-logo.png"
              alt="TIS Logo"
              className="w-12 h-12 object-contain shrink-0"
            />
            <div>
              <div className="font-moul text-sm text-[#3A0B2E]">{schoolNameKh}</div>
              <div className="text-[10px] font-bold tracking-wider uppercase text-amber-700">
                {schoolNameEn} • 天心国际学校
              </div>
            </div>
          </div>

          <div className="text-center flex-1">
            <div className="font-moul text-base text-[#3A0B2E]">
              បញ្ជីស្រង់វត្តមានសិស្សប្រចាំខែ
            </div>
            <div className="text-xs font-bold text-slate-700 mt-0.5">
              ថ្នាក់ {className} • {termCode} • ខែ {sheet.month} ឆ្នាំ {sheet.year} (ឆ្នាំសិក្សា{' '}
              {sheet.printConfig.academicYear || '២០២៥-២០២៦'})
            </div>
          </div>

          <div className="text-right text-[10.5px] text-slate-600 shrink-0">
            <div className="font-bold text-[#3A0B2E]">និមិត្តសញ្ញា៖</div>
            <div>
              <span className="font-bold text-emerald-700">វ</span>=វត្តមាន •{' '}
              <span className="font-bold text-sky-700">ច</span>=ច្បាប់ •{' '}
              <span className="font-bold text-rose-700">អ</span>=អត់ច្បាប់ •{' '}
              <span className="font-bold text-amber-700">យ</span>=យឺត
            </div>
          </div>
        </div>

        {recordedDates.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-600">
              មិនទាន់មានទិន្នន័យវត្តមានប្រចាំថ្ងៃសម្រាប់ខែនេះនៅឡើយទេ
            </p>
            <p className="text-xs text-slate-400">
              សូមចុច «ស្រង់វត្តមានប្រចាំថ្ងៃ» ហើយចុច «ដាក់វត្តមានទាំងអស់» ដើម្បីចាប់ផ្តើម!
            </p>
            <button
              type="button"
              onClick={() => setSubView('daily')}
              className="no-print mt-2 px-4 py-2 rounded-xl bg-[#E5007E] text-white text-xs font-bold cursor-pointer"
            >
              ទៅស្រង់វត្តមានថ្ងៃនេះ
            </button>
          </div>
        ) : (
          <>
            <p className="no-print text-[11px] text-slate-500 mb-2">
              គន្លឹះ៖ ចុចលើប្រអប់ថ្ងៃណាមួយក្នុងតារាងដើម្បីប្តូរស្ថានភាពវត្តមានភ្លាមៗ (វ → ច → អ → យ → ទទេ)។
            </p>
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#3A0B2E] text-white">
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center w-9">ល.រ</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left min-w-[140px]">
                    គោត្តនាម និង នាម
                  </th>
                  <th className="border border-slate-300 px-1 py-1.5 text-center w-9">ភេទ</th>
                  {recordedDates.map((d) => {
                    const h = formatShortDayHeader(d);
                    return (
                      <th
                        key={d}
                        className="border border-slate-300 px-1 py-1 text-center min-w-[28px]"
                        title={formatKhmerDateLabel(d)}
                      >
                        <div className="text-[9px] text-pink-200 leading-none">{h.wd}</div>
                        <div className="text-[10.5px] font-extrabold leading-tight">{h.day}</div>
                      </th>
                    );
                  })}
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center bg-emerald-800 w-10">
                    វត្តមាន
                  </th>
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center bg-sky-800 w-10">
                    ច្បាប់
                  </th>
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center bg-rose-800 w-10">
                    អត់ច្បាប់
                  </th>
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center bg-amber-700 w-10">
                    យឺត
                  </th>
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center bg-[#592C1E] w-12">
                    %
                  </th>
                </tr>
              </thead>
              <tbody>
                {sheet.students.map((st, idx) => {
                  const stats = studentStatsMap.get(st.id) ?? {
                    present: 0,
                    excused: 0,
                    unexcused: 0,
                    late: 0,
                    markedDays: 0,
                    attendanceRate: null,
                  };
                  return (
                    <tr
                      key={st.id}
                      className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                    >
                      <td className="border border-slate-200 px-1.5 py-1 text-center font-semibold tabular-nums">
                        {st.studentNo}
                      </td>
                      <td className="border border-slate-200 px-2 py-1 font-semibold text-slate-900">
                        {st.name || `សិស្ស #${st.studentNo}`}
                      </td>
                      <td className="border border-slate-200 px-1 py-1 text-center text-slate-600">
                        {st.gender === 'F' ? 'ស' : st.gender === 'M' ? 'ប' : ''}
                      </td>
                      {recordedDates.map((d) => {
                        const rec = dailyMap[d]?.[st.id];
                        const meta = rec ? ATTENDANCE_STATUS_META[rec.status] : null;
                        return (
                          <td
                            key={d}
                            onClick={() => cycleCellStatus(d, st.id)}
                            title={
                              rec
                                ? `${formatKhmerDateLabel(d)}: ${meta?.labelKh}${rec.note ? ` (${rec.note})` : ''}`
                                : `${formatKhmerDateLabel(d)}: ចុចដើម្បីដាក់វត្តមាន`
                            }
                            className={`border border-slate-200 px-0.5 py-1 text-center select-none ${
                              isLocked ? '' : 'cursor-pointer hover:bg-pink-50'
                            }`}
                          >
                            {meta ? (
                              <span
                                className={`inline-block w-5 h-5 leading-5 rounded text-[10px] font-extrabold border ${meta.badgeClass}`}
                              >
                                {meta.shortKh}
                              </span>
                            ) : (
                              <span className="text-slate-300">·</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="border border-slate-200 px-1 py-1 text-center font-bold text-emerald-700 tabular-nums">
                        {stats.present}
                      </td>
                      <td className="border border-slate-200 px-1 py-1 text-center font-bold text-sky-700 tabular-nums">
                        {stats.excused}
                      </td>
                      <td className="border border-slate-200 px-1 py-1 text-center font-bold text-rose-700 tabular-nums">
                        {stats.unexcused}
                      </td>
                      <td className="border border-slate-200 px-1 py-1 text-center font-bold text-amber-700 tabular-nums">
                        {stats.late}
                      </td>
                      <td className="border border-slate-200 px-1 py-1 text-center font-extrabold text-[#3A0B2E] tabular-nums">
                        {stats.attendanceRate !== null ? `${stats.attendanceRate}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Signature Footer for A4 Print */}
            <div className="mt-6 grid grid-cols-2 gap-8 text-center text-xs">
              <div>
                <div className="text-slate-600">បានឃើញ និងឯកភាព</div>
                <div className="font-moul text-xs text-[#3A0B2E] mt-1">
                  {sheet.printConfig.principalTitle || 'នាយកសាលា'}
                </div>
                <div className="h-12" />
                <div className="font-bold text-slate-800">
                  {sheet.printConfig.principalName || '....................................'}
                </div>
              </div>
              <div>
                <div className="text-slate-600">
                  {sheet.printConfig.locationPrefix} ខែ {sheet.month} ឆ្នាំ {sheet.year}
                </div>
                <div className="font-moul text-xs text-[#3A0B2E] mt-1">
                  {sheet.printConfig.teacherTitle || 'គ្រូបន្ទុកថ្នាក់'}
                </div>
                <div className="h-12" />
                <div className="font-bold text-slate-800">
                  {sheet.printConfig.teacherName || '....................................'}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
