import * as XLSX from 'xlsx';
import type { Gender, GradeSheet, StudentRow, SubjectColumn } from '../types/gradebook';
import { DEFAULT_GRADE_SCALE, KHMER_MONTHS, uid } from './calculations';

function normalizeGender(val: unknown): Gender {
  const s = String(val ?? '').trim().toUpperCase();
  if (s === 'M' || s === 'MALE' || s === 'ប្រុស' || s === 'ប' || s === '男') return 'M';
  if (s === 'F' || s === 'FEMALE' || s === 'ស្រី' || s === 'ស' || s === '女') return 'F';
  return '';
}

function khmerToAsciiDigits(str: string): string {
  const kh = '០១២៣៤៥៦៧៨៩';
  return str.replace(/[០-៩]/g, (ch) => String(kh.indexOf(ch)));
}

function parseNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const cleaned = khmerToAsciiDigits(String(val)).trim().replace(/,/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseDelimitedLine(line: string, delim: string): string[] {
  if (delim === '\t') {
    return line.split('\t').map((c) => c.trim());
  }
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delim && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function detectKhmerMonth(text: string): string | null {
  for (const m of KHMER_MONTHS) {
    if (text.includes(m)) return m;
  }
  return null;
}

function parseTableBlock(
  matrix: unknown[][],
  headerRowIdx: number,
  nextHeaderRowIdx: number,
  fallbackName: string
): GradeSheet | null {
  const rowA = (matrix[headerRowIdx] ?? []).map((v) => String(v ?? '').trim());
  const rowB = (matrix[headerRowIdx + 1] ?? []).map((v) => String(v ?? '').trim());

  // Determine if grouped two-row header (like TIS official sheet) or single-row header
  const hasGroupedHeader =
    rowA.some((c) => c.includes('លទ្ធផល') || c.includes('Core Subjects')) ||
    rowB.some((c) => c.includes('ពិន្ទុសរុប') || c.includes('មធ្យមភាគ'));

  const colNamesRow = hasGroupedHeader ? rowB : rowA;
  const dataStartIdx = hasGroupedHeader ? headerRowIdx + 2 : headerRowIdx + 1;

  // Locate result start column (ពិន្ទុសរុប / Total)
  let totalColIdx = colNamesRow.findIndex(
    (c) =>
      c.includes('ពិន្ទុសរុប') ||
      c.toLowerCase().includes('total') ||
      c.includes('មធ្យមភាគ') ||
      c.toLowerCase().includes('average')
  );

  // Locate Name & Gender columns
  let noColIdx = rowA.findIndex((c) => c === 'ល.រ' || c.toLowerCase() === 'no' || c === '#');
  if (noColIdx === -1) noColIdx = 0;

  let nameColIdx = rowA.findIndex(
    (c) => c.includes('គោត្តនាម') || c.includes('ឈ្មោះ') || c.toLowerCase().includes('name')
  );
  if (nameColIdx === -1) nameColIdx = 1;

  let genderColIdx = rowA.findIndex(
    (c) => c.includes('ភេទ') || c.toLowerCase() === 'sex' || c.toLowerCase() === 'gender'
  );
  if (genderColIdx === -1) genderColIdx = 2;

  const firstSubjIdx = genderColIdx + 1;
  if (totalColIdx === -1) {
    // Fallback: take all non-empty columns after gender until the last column
    totalColIdx = Math.max(firstSubjIdx + 1, colNamesRow.length);
  }

  // Extract subject columns
  const subjects: SubjectColumn[] = [];
  for (let c = firstSubjIdx; c < totalColIdx; c += 1) {
    const rawName = (colNamesRow[c] || rowA[c] || '').trim();
    subjects.push({
      id: uid('subj'),
      name: rawName || `Subject ${subjects.length + 1}`,
      maxScore: 100,
      weight: 1,
    });
  }
  if (subjects.length === 0) {
    subjects.push({ id: uid('subj'), name: 'Core English', maxScore: 100, weight: 1 });
  }

  // Locate remarks column if present
  const remarksColIdx = rowA.findIndex(
    (c) => c.includes('ផ្សេងៗ') || c.toLowerCase().includes('remark') || c.toLowerCase().includes('note')
  );

  // Inspect metadata lines above headerRowIdx (up to 6 lines back)
  let schoolName = 'សាលាអន្តរជាតិ ធានស៊ីន - Tian Xin International School';
  let gradeLevel = fallbackName;
  let month = 'តុលា';
  let resultMonth = 'តុលា';
  let year = String(new Date().getFullYear());
  const subjectGroupTitle =
    rowA.find((c) => c.includes('Subjects') || c.includes('មុខវិជ្ជា')) || 'Core Subjects (English)';

  const metaStart = Math.max(0, headerRowIdx - 6);
  for (let r = metaStart; r < headerRowIdx; r += 1) {
    const lineText = (matrix[r] ?? []).map((v) => String(v ?? '').trim()).filter(Boolean).join(' ');
    if (!lineText) continue;
    if (lineText.includes('សាលា') || lineText.toLowerCase().includes('school')) {
      schoolName = lineText;
    } else if (lineText.includes('តារាងស្រង់ពិន្ទុ')) {
      const m = detectKhmerMonth(lineText);
      if (m) month = m;
      const dashParts = lineText.split('-');
      if (dashParts.length > 1) {
        gradeLevel = dashParts.slice(1).join('-').trim();
      }
    } else if (lineText.includes('លទ្ធផល')) {
      const m = detectKhmerMonth(lineText);
      if (m) resultMonth = m;
      const yearMatch = lineText.match(/20\d{2}/);
      if (yearMatch) year = yearMatch[0];
    }
  }

  // Extract student rows
  const students: StudentRow[] = [];
  for (let r = dataStartIdx; r < nextHeaderRowIdx; r += 1) {
    const row = matrix[r] ?? [];
    const joined = row.map((v) => String(v ?? '').trim()).join(' ');
    if (
      joined.includes('បញ្ឈប់បញ្ជី') ||
      joined.includes('បានឃើញ') ||
      joined.includes('នាយកសាលា') ||
      joined.includes('សាលាអន្តរជាតិ')
    ) {
      break;
    }

    const name = String(row[nameColIdx] ?? '').trim();
    if (!name) continue;

    const noVal = parseNumber(row[noColIdx]);
    const gender = normalizeGender(row[genderColIdx]);
    const scores: Record<string, number | null> = {};
    subjects.forEach((subj, idx) => {
      scores[subj.id] = parseNumber(row[firstSubjIdx + idx]);
    });

    const remarks = remarksColIdx >= 0 ? String(row[remarksColIdx] ?? '').trim() : '';

    students.push({
      id: uid('st'),
      studentNo: noVal !== null ? Math.round(noVal) : students.length + 1,
      name,
      gender,
      scores,
      remarks,
    });
  }

  if (students.length === 0) return null;

  return {
    id: uid('sheet'),
    tabName: `${gradeLevel} (${month})`,
    schoolName,
    program: subjectGroupTitle.toLowerCase().includes('chinese') || subjectGroupTitle.includes('中文')
      ? 'Chinese'
      : subjectGroupTitle.includes('ខ្មែរ')
        ? 'Khmer'
        : 'English',
    gradeLevel,
    examType: 'ប្រចាំខែ',
    month,
    resultMonth,
    year,
    subjectGroupTitle,
    averageMode: 'scored-only',
    passThreshold: 50,
    gradeScale: [...DEFAULT_GRADE_SCALE],
    subjects,
    students,
    printConfig: {
      orientation: 'portrait',
      headerLayout: 'moeys-standard',
      academicYear: '២០២៥-២០២៦',
      showKingdomHeader: true,
      showLogo: true,
      showWallBorder: true,
      showRemarksCol: true,
      padToRows: Math.max(20, students.length),
      highlightTop3: true,
      colorMode: 'branded',
      lunarDateText: 'ថ្ងៃ................ ខែ.......... ឆ្នាំមមី ព.ស. ២៥៧០',
      locationPrefix: 'ធ្វើនៅ................ ថ្ងៃទី......',
      signatureMonth: month,
      signatureYear: year,
      principalTitle: 'នាយកសាលា',
      principalName: '',
      teacherTitle: 'គ្រូបន្ទុកថ្នាក់',
      teacherName: '',
    },
    updatedAt: new Date().toISOString(),
  };
}

export function parseMatrixToSheets(matrix: unknown[][], baseName = 'Imported Class'): GradeSheet[] {
  // Detect all header rows (supporting multi-table CSVs like the user's!)
  const headerIndices: number[] = [];
  for (let r = 0; r < matrix.length; r += 1) {
    const row = (matrix[r] ?? []).map((v) => String(v ?? '').trim());
    const hasNo = row.some((c) => c === 'ល.រ' || c.toLowerCase() === 'no' || c === '#');
    const hasName = row.some(
      (c) => c.includes('គោត្តនាម') || c.includes('ឈ្មោះ') || c.toLowerCase().includes('name')
    );
    if (hasNo && hasName) {
      headerIndices.push(r);
    }
  }

  const sheets: GradeSheet[] = [];
  if (headerIndices.length > 0) {
    headerIndices.forEach((hIdx, idx) => {
      const nextIdx = idx + 1 < headerIndices.length ? headerIndices[idx + 1] : matrix.length;
      const fallback = headerIndices.length > 1 ? `${baseName} #${idx + 1}` : baseName;
      const parsed = parseTableBlock(matrix, hIdx, nextIdx, fallback);
      if (parsed) sheets.push(parsed);
    });
  }

  return sheets;
}

export async function importWorkbookFile(file: File): Promise<GradeSheet[]> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'json') {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed as GradeSheet[];
    if (parsed && Array.isArray(parsed.sheets)) return parsed.sheets as GradeSheet[];
    throw new Error('ឯកសារ JSON មិនត្រឹមត្រូវតាមទម្រង់ Backup ទេ។');
  }

  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });
  const results: GradeSheet[] = [];

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    const parsedSheets = parseMatrixToSheets(matrix, sheetName);
    results.push(...parsedSheets);
  }

  return results;
}

export function parsePastedRosterOrTable(
  rawText: string,
  subjects: SubjectColumn[]
): { students: StudentRow[]; fullSheets: GradeSheet[] } {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n');

  const delim = rawText.includes('\t') ? '\t' : ',';
  const matrix = lines.map((line) => parseDelimitedLine(line, delim));

  // First check if pasted text is full TIS table(s)
  const fullSheets = parseMatrixToSheets(matrix, 'Imported Sheet');
  if (fullSheets.length > 0) {
    return { students: [], fullSheets };
  }

  // Otherwise parse as student rows to append into active sheet:
  // Formats supported:
  // - Name
  // - Name \t M/F
  // - No \t Name \t M/F \t s1 \t s2 ...
  // - Name \t M/F \t s1 \t s2 ...
  const students: StudentRow[] = [];
  for (const row of matrix) {
    const nonEmpty = row.filter((c) => c !== '');
    if (nonEmpty.length === 0) continue;

    let idx = 0;
    let studentNo = students.length + 1;
    const maybeNo = parseNumber(row[0]);
    if (maybeNo !== null && row.length >= 2 && Number.isNaN(Number(row[1]))) {
      studentNo = Math.round(maybeNo);
      idx = 1;
    }

    const name = (row[idx] ?? '').trim();
    if (!name) continue;
    idx += 1;

    let gender: Gender = '';
    if (idx < row.length) {
      const g = normalizeGender(row[idx]);
      if (g !== '' || row[idx] === '') {
        gender = g;
        idx += 1;
      }
    }

    const scores: Record<string, number | null> = {};
    subjects.forEach((subj, sIdx) => {
      scores[subj.id] = parseNumber(row[idx + sIdx]);
    });

    students.push({
      id: uid('st'),
      studentNo,
      name,
      gender,
      scores,
      remarks: '',
    });
  }

  return { students, fullSheets: [] };
}
