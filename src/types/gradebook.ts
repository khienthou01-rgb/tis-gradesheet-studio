export type Gender = 'M' | 'F' | '';

export type ProgramType = 'English' | 'Chinese' | 'Khmer' | 'General';

export type AverageMode = 'scored-only' | 'all-subjects';

export type ExamType =
  | 'ប្រចាំខែ'
  | 'ប្រឡងបញ្ចប់ Term'
  | 'ឆមាសទី ១'
  | 'ឆមាសទី ២'
  | 'ប្រចាំឆ្នាំ'
  | 'ផ្សេងៗ';

export type TermCode = 'Term 1' | 'Term 2' | 'Term 3' | 'Term 4';

export type AttendanceStatus = 'P' | 'E' | 'U' | 'L';

export interface DailyAttendanceRecord {
  status: AttendanceStatus;
  note?: string;
}

export interface GradeRule {
  grade: string;
  minAverage: number;
  labelKh: string;
  colorHex: string;
}

export interface SubjectColumn {
  id: string;
  name: string;
  shortName?: string;
  maxScore: number;
  weight: number;
}

export interface StudentRow {
  id: string;
  studentNo: number;
  name: string;
  gender: Gender;
  scores: Record<string, number | null>;
  excusedAbsences?: number;
  unexcusedAbsences?: number;
  remarks: string;
}

export interface PrintConfig {
  orientation: 'landscape' | 'portrait';
  headerLayout?: 'moeys-standard' | 'centered-tis';
  academicYear?: string;
  showKingdomHeader: boolean;
  showLogo: boolean;
  showWallBorder?: boolean;
  showRemarksCol?: boolean;
  padToRows: number; // 0 = no padding, or e.g. 20 / 25
  highlightTop3: boolean;
  colorMode: 'branded' | 'formal-bw';
  lunarDateText: string;
  locationPrefix: string;
  signatureMonth: string;
  signatureYear: string;
  principalTitle: string;
  principalName: string;
  teacherTitle: string;
  teacherName: string;
}

export interface GradeSheet {
  id: string;
  tabName: string;
  schoolName: string;
  program: ProgramType;
  gradeLevel: string;
  examType: ExamType;
  term?: TermCode;
  month: string;
  resultMonth: string;
  year: string;
  subjectGroupTitle: string;
  averageMode: AverageMode;
  passThreshold: number;
  gradeScale: GradeRule[];
  subjects: SubjectColumn[];
  students: StudentRow[];
  /** Daily roll-call map: ISO date ("YYYY-MM-DD") -> studentId -> { status, note } */
  dailyAttendance?: Record<string, Record<string, DailyAttendanceRecord>>;
  isLocked?: boolean;
  showAttendanceCols?: boolean;
  printConfig: PrintConfig;
  updatedAt: string;
}

export type TermFormulaMode =
  | 'equal-months'
  | 'cambodia-50-50'
  | 'intl-60-40'
  | 'annual-sem1-sem2'
  | 'annual-terms';

export interface TermStudentRow {
  key: string;
  studentNo: number;
  name: string;
  gender: Gender;
  sheetAverages: Record<string, number | null>;
  termAverages?: Record<TermCode, number | null>;
  monthlyAverage: number | null;
  semesterExamAverage: number | null;
  sem1Average: number | null;
  sem2Average: number | null;
  finalAverage: number | null;
  rank: number | null;
  grade: string;
  gradeLabelKh: string;
  gradeColorHex: string;
  trendDelta: number | null;
  totalExcused: number;
  totalUnexcused: number;
  totalLate?: number;
  totalPresent?: number;
}

export interface ComputedStudentResult {
  student: StudentRow;
  total: number | null;
  average: number | null;
  rank: number | null;
  grade: string;
  gradeLabelKh: string;
  gradeColorHex: string;
  scoredSubjectCount: number;
  totalSubjectCount: number;
  isComplete: boolean;
  isPassed: boolean | null; // null if no scores entered
}

export interface SheetSummary {
  totalStudents: number;
  maleCount: number;
  femaleCount: number;
  unknownGenderCount: number;
  scoredStudentsCount: number;
  unscoredStudentsCount: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  classAverage: number | null;
  highestAverage: number | null;
  lowestAverage: number | null;
  gradeCounts: Record<string, number>;
  subjectAverages: Record<string, number | null>;
}

export type AuditSeverity = 'error' | 'warning' | 'info';

export interface AuditIssue {
  id: string;
  severity: AuditSeverity;
  code:
    | 'MONTH_MISMATCH'
    | 'OUT_OF_RANGE'
    | 'MISSING_GENDER'
    | 'PARTIAL_SCORES'
    | 'NO_SCORES'
    | 'DUPLICATE_NAME'
    | 'DUPLICATE_NO'
    | 'EMPTY_SUBJECT_NAME';
  titleKh: string;
  detailKh: string;
  studentId?: string;
  subjectId?: string;
  canAutoFix?: boolean;
}

export interface SubjectPreset {
  id: string;
  name: string;
  program: ProgramType;
  groupTitle: string;
  subjects: Omit<SubjectColumn, 'id'>[];
}
