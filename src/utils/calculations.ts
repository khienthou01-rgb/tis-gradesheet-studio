import type {
  AttendanceStatus,
  AuditIssue,
  ComputedStudentResult,
  DailyAttendanceRecord,
  GradeRule,
  GradeSheet,
  SheetSummary,
  SubjectPreset,
  TermCode,
  TermFormulaMode,
  TermStudentRow,
} from '../types/gradebook';

export const TERM_LIST: readonly TermCode[] = ['Term 1', 'Term 2', 'Term 3', 'Term 4'] as const;

export const TERM_META: Record<
  TermCode,
  {
    code: TermCode;
    short: string;
    labelKh: string;
    badgeClass: string;
    activeClass: string;
  }
> = {
  'Term 1': {
    code: 'Term 1',
    short: 'T1',
    labelKh: 'ត្រីមាសទី ១ (Term 1)',
    badgeClass: 'bg-pink-50 text-[#C91E73] border-pink-200',
    activeClass: 'bg-[#E5007E] text-white border-[#E5007E]',
  },
  'Term 2': {
    code: 'Term 2',
    short: 'T2',
    labelKh: 'ត្រីមាសទី ២ (Term 2)',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    activeClass: 'bg-indigo-600 text-white border-indigo-600',
  },
  'Term 3': {
    code: 'Term 3',
    short: 'T3',
    labelKh: 'ត្រីមាសទី ៣ (Term 3)',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    activeClass: 'bg-emerald-600 text-white border-emerald-600',
  },
  'Term 4': {
    code: 'Term 4',
    short: 'T4',
    labelKh: 'ត្រីមាសទី ៤ (Term 4)',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    activeClass: 'bg-amber-600 text-white border-amber-600',
  },
};

export function inferTermFromMonth(month: string): TermCode {
  if (month === 'តុលា' || month === 'វិច្ឆិកា' || month === 'ធ្នូ') return 'Term 1';
  if (month === 'មករា' || month === 'កុម្ភៈ' || month === 'មីនា') return 'Term 2';
  if (month === 'មេសា' || month === 'ឧសភា' || month === 'មិថុនា') return 'Term 3';
  if (month === 'កក្កដា' || month === 'សីហា' || month === 'កញ្ញា') return 'Term 4';
  return 'Term 1';
}

export function getSheetTerm(sheet: Pick<GradeSheet, 'term' | 'month'>): TermCode {
  if (
    sheet.term === 'Term 1' ||
    sheet.term === 'Term 2' ||
    sheet.term === 'Term 3' ||
    sheet.term === 'Term 4'
  ) {
    return sheet.term;
  }
  return inferTermFromMonth(sheet.month);
}

export interface StudentAttendanceStats {
  present: number;
  excused: number;
  unexcused: number;
  late: number;
  markedDays: number;
  attendanceRate: number | null;
}

export function computeStudentAttendanceStats(
  dailyAttendance: Record<string, Record<string, DailyAttendanceRecord>> | undefined,
  studentId: string
): StudentAttendanceStats {
  let present = 0;
  let excused = 0;
  let unexcused = 0;
  let late = 0;
  if (dailyAttendance) {
    for (const dateKey of Object.keys(dailyAttendance)) {
      const rec = dailyAttendance[dateKey]?.[studentId];
      if (!rec) continue;
      if (rec.status === 'P') present += 1;
      else if (rec.status === 'E') excused += 1;
      else if (rec.status === 'U') unexcused += 1;
      else if (rec.status === 'L') late += 1;
    }
  }
  const markedDays = present + excused + unexcused + late;
  const attended = present + late;
  const attendanceRate = markedDays > 0 ? round2((attended / markedDays) * 100) : null;
  return { present, excused, unexcused, late, markedDays, attendanceRate };
}

export function syncDailyAttendanceToSheet(
  sheet: GradeSheet,
  nextDailyAttendance: Record<string, Record<string, DailyAttendanceRecord>>
): GradeSheet {
  const hasAnyDate = Object.keys(nextDailyAttendance).some(
    (d) => Object.keys(nextDailyAttendance[d] || {}).length > 0
  );
  if (!hasAnyDate) {
    return { ...sheet, dailyAttendance: nextDailyAttendance };
  }
  const nextStudents = sheet.students.map((st) => {
    const stats = computeStudentAttendanceStats(nextDailyAttendance, st.id);
    return {
      ...st,
      excusedAbsences: stats.excused,
      unexcusedAbsences: stats.unexcused,
    };
  });
  return {
    ...sheet,
    dailyAttendance: nextDailyAttendance,
    students: nextStudents,
  };
}

export const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  {
    code: AttendanceStatus;
    shortKh: string;
    labelKh: string;
    badgeClass: string;
    pillActiveClass: string;
  }
> = {
  P: {
    code: 'P',
    shortKh: 'វ',
    labelKh: 'វត្តមាន',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    pillActiveClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
  },
  E: {
    code: 'E',
    shortKh: 'ច',
    labelKh: 'មានច្បាប់',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    pillActiveClass: 'bg-sky-600 text-white border-sky-600 shadow-xs',
  },
  U: {
    code: 'U',
    shortKh: 'អ',
    labelKh: 'អត់ច្បាប់',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    pillActiveClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
  },
  L: {
    code: 'L',
    shortKh: 'យ',
    labelKh: 'មកយឺត',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    pillActiveClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
  },
};

export const KHMER_MONTHS = [
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
  'វិច្ឆិកា',
  'ធ្នូ',
] as const;

export const DEFAULT_GRADE_SCALE: GradeRule[] = [
  { grade: 'A', minAverage: 90, labelKh: 'ល្អប្រសើរ', colorHex: '#059669' },
  { grade: 'B', minAverage: 80, labelKh: 'ល្អណាស់', colorHex: '#2563EB' },
  { grade: 'C', minAverage: 70, labelKh: 'ល្អ', colorHex: '#7C3AED' },
  { grade: 'D', minAverage: 60, labelKh: 'ល្អបង្គួរ', colorHex: '#D97706' },
  { grade: 'E', minAverage: 50, labelKh: 'មធ្យម', colorHex: '#EA580C' },
  { grade: 'F', minAverage: 0, labelKh: 'ធ្លាក់', colorHex: '#DC2626' },
];

export const MOEYS_GRADE_SCALE: GradeRule[] = [
  { grade: 'A', minAverage: 85, labelKh: 'ល្អប្រសើរ', colorHex: '#059669' },
  { grade: 'B', minAverage: 70, labelKh: 'ល្អណាស់', colorHex: '#2563EB' },
  { grade: 'C', minAverage: 50, labelKh: 'ល្អ / មធ្យម', colorHex: '#D97706' },
  { grade: 'F', minAverage: 0, labelKh: 'ធ្លាក់', colorHex: '#DC2626' },
];

export const SUBJECT_PRESETS: SubjectPreset[] = [
  {
    id: 'eng-6',
    name: 'English — ៦ មុខវិជ្ជា (ពេញលេញ)',
    program: 'English',
    groupTitle: 'Core Subjects (English)',
    subjects: [
      { name: 'Core English', maxScore: 100, weight: 1 },
      { name: 'Listening / Phonics', maxScore: 100, weight: 1 },
      { name: 'Writing', maxScore: 100, weight: 1 },
      { name: 'Speaking / Reading', maxScore: 100, weight: 1 },
      { name: 'Presentation', maxScore: 100, weight: 1 },
      { name: 'Arts and Crafts', maxScore: 100, weight: 1 },
    ],
  },
  {
    id: 'eng-5',
    name: 'English — ៥ មុខវិជ្ជា (គ្មាន Presentation)',
    program: 'English',
    groupTitle: 'Core Subjects (English)',
    subjects: [
      { name: 'Core English', maxScore: 100, weight: 1 },
      { name: 'Listening / Phonics', maxScore: 100, weight: 1 },
      { name: 'Writing', maxScore: 100, weight: 1 },
      { name: 'Speaking / Reading', maxScore: 100, weight: 1 },
      { name: 'Arts and Crafts', maxScore: 100, weight: 1 },
    ],
  },
  {
    id: 'eng-4',
    name: 'English — ៤ មុខវិជ្ជា (សង្ខេប)',
    program: 'English',
    groupTitle: 'Core Subjects (English)',
    subjects: [
      { name: 'Core English', maxScore: 100, weight: 1 },
      { name: 'Writing', maxScore: 100, weight: 1 },
      { name: 'Speaking / Reading', maxScore: 100, weight: 1 },
      { name: 'Presentation', maxScore: 100, weight: 1 },
    ],
  },
  {
    id: 'chi-5',
    name: 'Chinese (ភាសាចិន) — ៥ មុខវិជ្ជា',
    program: 'Chinese',
    groupTitle: 'Core Subjects (中文 / Chinese)',
    subjects: [
      { name: '综合汉语 (Comprehensive)', maxScore: 100, weight: 1 },
      { name: '听力 (Listening)', maxScore: 100, weight: 1 },
      { name: '口语 (Speaking)', maxScore: 100, weight: 1 },
      { name: '阅读 (Reading)', maxScore: 100, weight: 1 },
      { name: '汉字书写 (Writing)', maxScore: 100, weight: 1 },
    ],
  },
  {
    id: 'kh-6',
    name: 'Khmer Program (កម្មវិធីខ្មែរ) — ៦ មុខវិជ្ជា',
    program: 'Khmer',
    groupTitle: 'មុខវិជ្ជាចំណេះទូទៅខ្មែរ',
    subjects: [
      { name: 'ភាសាខ្មែរ', maxScore: 100, weight: 1 },
      { name: 'គណិតវិទ្យា', maxScore: 100, weight: 1 },
      { name: 'វិទ្យាសាស្ត្រ', maxScore: 100, weight: 1 },
      { name: 'សិក្សាសង្គម', maxScore: 100, weight: 1 },
      { name: 'អប់រំកាយ និងសិល្បៈ', maxScore: 100, weight: 1 },
      { name: 'កុំព្យូទ័រ', maxScore: 100, weight: 1 },
    ],
  },
];

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatScore(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '';
  const rounded = round2(val);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '');
}

export function formatAvg(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return round2(val).toFixed(2);
}

export function getGradeForAverage(
  avg: number | null,
  scale: GradeRule[] = DEFAULT_GRADE_SCALE
): GradeRule {
  if (avg === null || Number.isNaN(avg)) {
    return { grade: '—', minAverage: -1, labelKh: 'មិនទាន់មានពិន្ទុ', colorHex: '#94A3B8' };
  }
  const sorted = [...scale].sort((a, b) => b.minAverage - a.minAverage);
  for (const rule of sorted) {
    if (avg >= rule.minAverage) return rule;
  }
  return sorted[sorted.length - 1] ?? DEFAULT_GRADE_SCALE[DEFAULT_GRADE_SCALE.length - 1];
}

export function computeSheetResults(sheet: GradeSheet): {
  rows: ComputedStudentResult[];
  summary: SheetSummary;
} {
  const subjects = sheet.subjects;
  const totalSubjectCount = subjects.length;

  // Step 1: Compute total & average for each student
  const preliminary = sheet.students.map((student) => {
    let sumWeighted = 0;
    let totalWeightScored = 0;
    let totalWeightAll = 0;
    let rawSum = 0;
    let scoredCount = 0;

    for (const subj of subjects) {
      const weight = subj.weight > 0 ? subj.weight : 1;
      totalWeightAll += weight;
      const val = student.scores[subj.id];
      if (val !== null && val !== undefined && !Number.isNaN(val)) {
        rawSum += val;
        // Normalize to 100 if maxScore != 100 for average calculation
        const normalized = subj.maxScore > 0 ? (val / subj.maxScore) * 100 : val;
        sumWeighted += normalized * weight;
        totalWeightScored += weight;
        scoredCount += 1;
      }
    }

    const total = scoredCount > 0 ? round2(rawSum) : null;
    let average: number | null = null;
    if (scoredCount > 0) {
      const denom = sheet.averageMode === 'all-subjects' ? totalWeightAll : totalWeightScored;
      average = denom > 0 ? round2(sumWeighted / denom) : null;
    }

    const gradeRule = getGradeForAverage(average, sheet.gradeScale);
    const isPassed = average === null ? null : average >= sheet.passThreshold;

    return {
      student,
      total,
      average,
      rank: null as number | null,
      grade: gradeRule.grade,
      gradeLabelKh: gradeRule.labelKh,
      gradeColorHex: gradeRule.colorHex,
      scoredSubjectCount: scoredCount,
      totalSubjectCount,
      isComplete: scoredCount === totalSubjectCount && totalSubjectCount > 0,
      isPassed,
    };
  });

  // Step 2: Competition Ranking (1, 2, 2, 4) based on rounded average
  const rankedPool = preliminary
    .filter((r) => r.average !== null)
    .sort((a, b) => {
      const diff = (b.average ?? 0) - (a.average ?? 0);
      if (Math.abs(diff) > 0.0001) return diff;
      return (b.total ?? 0) - (a.total ?? 0);
    });

  const rankById = new Map<string, number>();
  let prevAvg: number | null = null;
  let currentRank = 0;

  rankedPool.forEach((item, idx) => {
    if (prevAvg === null || Math.abs((item.average ?? 0) - prevAvg) > 0.0001) {
      currentRank = idx + 1;
      prevAvg = item.average;
    }
    rankById.set(item.student.id, currentRank);
  });

  const rows: ComputedStudentResult[] = preliminary.map((item) => ({
    ...item,
    rank: rankById.get(item.student.id) ?? null,
  }));

  // Step 3: Build summary
  let maleCount = 0;
  let femaleCount = 0;
  let unknownGenderCount = 0;
  let scoredStudentsCount = 0;
  let passedCount = 0;
  let failedCount = 0;
  let avgSum = 0;
  let highestAverage: number | null = null;
  let lowestAverage: number | null = null;

  const gradeCounts: Record<string, number> = {};
  for (const rule of sheet.gradeScale) {
    gradeCounts[rule.grade] = 0;
  }

  for (const r of rows) {
    if (r.student.gender === 'M') maleCount += 1;
    else if (r.student.gender === 'F') femaleCount += 1;
    else unknownGenderCount += 1;

    if (r.average !== null) {
      scoredStudentsCount += 1;
      avgSum += r.average;
      if (highestAverage === null || r.average > highestAverage) highestAverage = r.average;
      if (lowestAverage === null || r.average < lowestAverage) lowestAverage = r.average;
      if (r.isPassed) passedCount += 1;
      else failedCount += 1;
      gradeCounts[r.grade] = (gradeCounts[r.grade] ?? 0) + 1;
    }
  }

  const subjectAverages: Record<string, number | null> = {};
  for (const subj of subjects) {
    let sSum = 0;
    let sCount = 0;
    for (const st of sheet.students) {
      const v = st.scores[subj.id];
      if (v !== null && v !== undefined && !Number.isNaN(v)) {
        sSum += v;
        sCount += 1;
      }
    }
    subjectAverages[subj.id] = sCount > 0 ? round2(sSum / sCount) : null;
  }

  const totalStudents = rows.length;
  const unscoredStudentsCount = totalStudents - scoredStudentsCount;
  const passRate = scoredStudentsCount > 0 ? round2((passedCount / scoredStudentsCount) * 100) : 0;
  const classAverage = scoredStudentsCount > 0 ? round2(avgSum / scoredStudentsCount) : null;

  return {
    rows,
    summary: {
      totalStudents,
      maleCount,
      femaleCount,
      unknownGenderCount,
      scoredStudentsCount,
      unscoredStudentsCount,
      passedCount,
      failedCount,
      passRate,
      classAverage,
      highestAverage,
      lowestAverage,
      gradeCounts,
      subjectAverages,
    },
  };
}

export function auditSheet(sheet: GradeSheet, rows: ComputedStudentResult[]): AuditIssue[] {
  const issues: AuditIssue[] = [];

  // 1. Month mismatch between title, result subtitle, and signature date
  if (
    sheet.examType === 'ប្រចាំខែ' &&
    (sheet.month !== sheet.resultMonth ||
      (sheet.printConfig.signatureMonth && sheet.printConfig.signatureMonth !== sheet.month))
  ) {
    issues.push({
      id: 'month-mismatch',
      severity: 'warning',
      code: 'MONTH_MISMATCH',
      titleKh: 'ខែនៅក្បាលតារាង និងបាតតារាងមិនដូចគ្នា',
      detailKh: `ចំណងជើង៖ ខែ «${sheet.month}» • បន្ទាត់លទ្ធផល៖ ខែ «${sheet.resultMonth}» • ហត្ថលេខា៖ ខែ «${sheet.printConfig.signatureMonth}»`,
      canAutoFix: true,
    });
  }

  // 2. Empty subject names
  sheet.subjects.forEach((subj, idx) => {
    if (!subj.name.trim()) {
      issues.push({
        id: `empty-subj-${subj.id}`,
        severity: 'error',
        code: 'EMPTY_SUBJECT_NAME',
        titleKh: `ឈ្មោះមុខវិជ្ជាទី ${idx + 1} នៅទទេ`,
        detailKh: 'សូមបញ្ចូលឈ្មោះមុខវិជ្ជា ដើម្បីកុំឲ្យបាត់ក្បាលជួរឈរពេលបោះពុម្ព។',
        subjectId: subj.id,
      });
    }
  });

  // 3. Duplicate student numbers or names
  const seenNos = new Map<number, string>();
  const seenNames = new Map<string, string>();

  rows.forEach((r) => {
    const st = r.student;
    const cleanName = st.name.trim().toLowerCase();

    if (seenNos.has(st.studentNo)) {
      issues.push({
        id: `dup-no-${st.id}`,
        severity: 'warning',
        code: 'DUPLICATE_NO',
        titleKh: `លេខរៀង (ល.រ) ${st.studentNo} ជាន់គ្នា`,
        detailKh: `សិស្ស «${st.name || 'គ្មានឈ្មោះ'}» មានលេខរៀងជាន់ជាមួយ «${seenNos.get(st.studentNo)}»`,
        studentId: st.id,
        canAutoFix: true,
      });
    } else {
      seenNos.set(st.studentNo, st.name);
    }

    if (cleanName) {
      if (seenNames.has(cleanName)) {
        issues.push({
          id: `dup-name-${st.id}`,
          severity: 'warning',
          code: 'DUPLICATE_NAME',
          titleKh: `ឈ្មោះសិស្សជាន់គ្នា៖ ${st.name}`,
          detailKh: 'សូមពិនិត្យថាតើបញ្ចូលឈ្មោះសិស្សដដែល ២ ដងឬទេ។',
          studentId: st.id,
        });
      } else {
        seenNames.set(cleanName, st.id);
      }
    }

    // 4. Out-of-range scores
    for (const subj of sheet.subjects) {
      const val = st.scores[subj.id];
      if (val !== null && val !== undefined) {
        if (val < 0 || val > subj.maxScore) {
          issues.push({
            id: `range-${st.id}-${subj.id}`,
            severity: 'error',
            code: 'OUT_OF_RANGE',
            titleKh: `ពិន្ទុលើសកំណត់៖ ${st.name}`,
            detailKh: `មុខវិជ្ជា «${subj.name}» មានពិន្ទុ ${val} (គួរនៅចន្លោះ 0–${subj.maxScore})`,
            studentId: st.id,
            subjectId: subj.id,
          });
        }
      }
    }

    // 5. Missing gender
    if (!st.gender) {
      issues.push({
        id: `gender-${st.id}`,
        severity: 'warning',
        code: 'MISSING_GENDER',
        titleKh: `មិនទាន់បញ្ចូលភេទ (M/F)៖ ${st.name || `ល.រ ${st.studentNo}`}`,
        detailKh: 'ការបាត់ភេទធ្វើឲ្យចំនួនសិស្សប្រុស/ស្រីមិនគ្រប់ចំនួនសិស្សសរុប។',
        studentId: st.id,
      });
    }

    // 6. Partial scores vs completely unscored
    if (r.scoredSubjectCount > 0 && r.scoredSubjectCount < r.totalSubjectCount) {
      issues.push({
        id: `partial-${st.id}`,
        severity: 'warning',
        code: 'PARTIAL_SCORES',
        titleKh: `បាត់ពិន្ទុខ្លះ៖ ${st.name}`,
        detailKh: `ទើបបញ្ចូលបាន ${r.scoredSubjectCount}/${r.totalSubjectCount} មុខវិជ្ជា (មធ្យមភាគបច្ចុប្បន្នគិតតាមរបៀប «${sheet.averageMode === 'scored-only' ? 'ចែកតាមមុខវិជ្ជាមានពិន្ទុ' : 'ចែកតាមមុខវិជ្ជាទាំងអស់'}»)`,
        studentId: st.id,
      });
    } else if (r.scoredSubjectCount === 0 && r.totalSubjectCount > 0) {
      issues.push({
        id: `noscore-${st.id}`,
        severity: 'info',
        code: 'NO_SCORES',
        titleKh: `មិនទាន់មានពិន្ទុ៖ ${st.name || `ល.រ ${st.studentNo}`}`,
        detailKh: 'សិស្សនេះមិនទាន់ត្រូវបានបញ្ចូលពិន្ទុទេ ហើយមិនត្រូវបានរាប់ថាធ្លាក់ឡើយ។',
        studentId: st.id,
      });
    }
  });

  return issues;
}

export function getNextKhmerMonth(month: string): string {
  const idx = KHMER_MONTHS.indexOf(month as (typeof KHMER_MONTHS)[number]);
  if (idx === -1) return KHMER_MONTHS[0];
  return KHMER_MONTHS[(idx + 1) % KHMER_MONTHS.length];
}

export function getBaseClassName(sheet: GradeSheet): string {
  const stripped = sheet.tabName.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return stripped || sheet.gradeLevel.trim() || 'Untitled Class';
}

export function getClassKey(sheet: GradeSheet): string {
  return `${getBaseClassName(sheet).toLowerCase()}__${sheet.program}`;
}

export function getSheetPeriodLabel(sheet: GradeSheet): string {
  if (sheet.examType === 'ប្រចាំខែ') {
    return `${sheet.month} ${sheet.year}`;
  }
  return `${sheet.examType} (${sheet.month})`;
}

export function sortClassSheetsChronologically(list: GradeSheet[]): GradeSheet[] {
  const termOrder: Record<TermCode, number> = {
    'Term 1': 1,
    'Term 2': 2,
    'Term 3': 3,
    'Term 4': 4,
  };
  const examOrder: Record<GradeSheet['examType'], number> = {
    ប្រចាំខែ: 1,
    'ប្រឡងបញ្ចប់ Term': 2,
    'ឆមាសទី ១': 3,
    'ឆមាសទី ២': 4,
    ប្រចាំឆ្នាំ: 5,
    ផ្សេងៗ: 6,
  };
  return [...list].sort((a, b) => {
    const yDiff = Number(a.year || 0) - Number(b.year || 0);
    if (yDiff !== 0) return yDiff;
    const tDiff = (termOrder[getSheetTerm(a)] ?? 9) - (termOrder[getSheetTerm(b)] ?? 9);
    if (tDiff !== 0) return tDiff;
    const eDiff = (examOrder[a.examType] ?? 9) - (examOrder[b.examType] ?? 9);
    if (eDiff !== 0) return eDiff;
    const mA = KHMER_MONTHS.indexOf(a.month as (typeof KHMER_MONTHS)[number]);
    const mB = KHMER_MONTHS.indexOf(b.month as (typeof KHMER_MONTHS)[number]);
    return (mA === -1 ? 99 : mA) - (mB === -1 ? 99 : mB);
  });
}

export function computeTermSummary(
  classSheets: GradeSheet[],
  formulaMode: TermFormulaMode,
  gradeScale: GradeRule[] = DEFAULT_GRADE_SCALE
): {
  orderedSheets: GradeSheet[];
  monthlySheets: GradeSheet[];
  semesterSheets: GradeSheet[];
  rows: TermStudentRow[];
} {
  const orderedSheets = sortClassSheetsChronologically(classSheets);
  const monthlySheets = orderedSheets.filter((s) => s.examType === 'ប្រចាំខែ');
  const semesterSheets = orderedSheets.filter(
    (s) =>
      s.examType === 'ប្រឡងបញ្ចប់ Term' ||
      s.examType === 'ឆមាសទី ១' ||
      s.examType === 'ឆមាសទី ២'
  );

  // Map every student across sheets by normalized name (fallback to studentNo)
  const studentMap = new Map<
    string,
    {
      key: string;
      studentNo: number;
      name: string;
      gender: GradeSheet['students'][number]['gender'];
      sheetAverages: Record<string, number | null>;
      totalExcused: number;
      totalUnexcused: number;
      totalLate: number;
      totalPresent: number;
    }
  >();

  for (const sh of orderedSheets) {
    const { rows } = computeSheetResults(sh);
    for (const r of rows) {
      const cleanName = r.student.name.trim().toLowerCase().replace(/\s+/g, ' ');
      const key = cleanName || `__no_${r.student.studentNo}`;
      let entry = studentMap.get(key);
      if (!entry) {
        entry = {
          key,
          studentNo: r.student.studentNo,
          name: r.student.name.trim() || `សិស្ស #${r.student.studentNo}`,
          gender: r.student.gender,
          sheetAverages: {},
          totalExcused: 0,
          totalUnexcused: 0,
          totalLate: 0,
          totalPresent: 0,
        };
        studentMap.set(key, entry);
      } else if (!entry.gender && r.student.gender) {
        entry.gender = r.student.gender;
      }
      entry.sheetAverages[sh.id] = r.average;
      entry.totalExcused += r.student.excusedAbsences || 0;
      entry.totalUnexcused += r.student.unexcusedAbsences || 0;
      const dailyStats = computeStudentAttendanceStats(sh.dailyAttendance, r.student.id);
      entry.totalLate += dailyStats.late;
      entry.totalPresent += dailyStats.present;
    }
  }

  const sem1Sheets = orderedSheets.filter((s) => s.examType === 'ឆមាសទី ១');
  const sem2Sheets = orderedSheets.filter((s) => s.examType === 'ឆមាសទី ២');

  const avgOf = (vals: Array<number | null | undefined>): number | null => {
    const valid = vals.filter((v): v is number => v !== null && v !== undefined && !Number.isNaN(v));
    if (valid.length === 0) return null;
    return round2(valid.reduce((acc, v) => acc + v, 0) / valid.length);
  };

  const sheetsByTerm: Record<TermCode, GradeSheet[]> = {
    'Term 1': orderedSheets.filter((s) => getSheetTerm(s) === 'Term 1'),
    'Term 2': orderedSheets.filter((s) => getSheetTerm(s) === 'Term 2'),
    'Term 3': orderedSheets.filter((s) => getSheetTerm(s) === 'Term 3'),
    'Term 4': orderedSheets.filter((s) => getSheetTerm(s) === 'Term 4'),
  };

  const preliminary = Array.from(studentMap.values()).map((entry) => {
    const monthlyVals = monthlySheets.map((s) => entry.sheetAverages[s.id]);
    const monthlyAverage = avgOf(monthlyVals);
    const semesterExamAverage = avgOf(semesterSheets.map((s) => entry.sheetAverages[s.id]));
    const sem1Average = avgOf(sem1Sheets.map((s) => entry.sheetAverages[s.id]));
    const sem2Average = avgOf(sem2Sheets.map((s) => entry.sheetAverages[s.id]));

    const termAverages: Record<TermCode, number | null> = {
      'Term 1': avgOf(sheetsByTerm['Term 1'].map((s) => entry.sheetAverages[s.id])),
      'Term 2': avgOf(sheetsByTerm['Term 2'].map((s) => entry.sheetAverages[s.id])),
      'Term 3': avgOf(sheetsByTerm['Term 3'].map((s) => entry.sheetAverages[s.id])),
      'Term 4': avgOf(sheetsByTerm['Term 4'].map((s) => entry.sheetAverages[s.id])),
    };

    let finalAverage: number | null = null;
    if (formulaMode === 'equal-months') {
      finalAverage = avgOf(orderedSheets.map((s) => entry.sheetAverages[s.id]));
    } else if (formulaMode === 'cambodia-50-50') {
      if (monthlyAverage !== null && semesterExamAverage !== null) {
        finalAverage = round2(monthlyAverage * 0.5 + semesterExamAverage * 0.5);
      } else {
        finalAverage = monthlyAverage ?? semesterExamAverage;
      }
    } else if (formulaMode === 'intl-60-40') {
      if (monthlyAverage !== null && semesterExamAverage !== null) {
        finalAverage = round2(monthlyAverage * 0.6 + semesterExamAverage * 0.4);
      } else {
        finalAverage = monthlyAverage ?? semesterExamAverage;
      }
    } else if (formulaMode === 'annual-sem1-sem2') {
      if (sem1Average !== null && sem2Average !== null) {
        finalAverage = round2((sem1Average + sem2Average) / 2);
      } else {
        finalAverage = sem1Average ?? sem2Average ?? monthlyAverage;
      }
    } else if (formulaMode === 'annual-terms') {
      finalAverage = avgOf(TERM_LIST.map((t) => termAverages[t]));
    }

    // Trend delta: latest scored period vs previous scored period
    const scoredTimeline = orderedSheets
      .map((s) => entry.sheetAverages[s.id])
      .filter((v): v is number => v !== null && v !== undefined);
    const trendDelta =
      scoredTimeline.length >= 2
        ? round2(scoredTimeline[scoredTimeline.length - 1] - scoredTimeline[scoredTimeline.length - 2])
        : null;

    const gradeRule = getGradeForAverage(finalAverage, gradeScale);
    return {
      ...entry,
      termAverages,
      monthlyAverage,
      semesterExamAverage,
      sem1Average,
      sem2Average,
      finalAverage,
      rank: null as number | null,
      grade: gradeRule.grade,
      gradeLabelKh: gradeRule.labelKh,
      gradeColorHex: gradeRule.colorHex,
      trendDelta,
    };
  });

  // Assign competition ranks (1, 2, 2, 4)
  const scored = preliminary
    .filter((r) => r.finalAverage !== null)
    .sort((a, b) => (b.finalAverage ?? 0) - (a.finalAverage ?? 0));

  const rankByKey = new Map<string, number>();
  let prevVal: number | null = null;
  let currentRank = 0;
  scored.forEach((item, idx) => {
    const val = round2(item.finalAverage ?? 0);
    if (prevVal === null || Math.abs(val - prevVal) > 0.0001) {
      currentRank = idx + 1;
      prevVal = val;
    }
    rankByKey.set(item.key, currentRank);
  });

  const rows: TermStudentRow[] = preliminary
    .map((r) => ({
      ...r,
      rank: rankByKey.get(r.key) ?? null,
    }))
    .sort((a, b) => {
      if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
      if (a.rank !== null) return -1;
      if (b.rank !== null) return 1;
      return a.studentNo - b.studentNo;
    });

  return { orderedSheets, monthlySheets, semesterSheets, rows };
}
