import type { GradeSheet, StudentRow, SubjectColumn } from '../types/gradebook';
import { DEFAULT_GRADE_SCALE } from '../utils/calculations';

function makeSubjects(names: string[], prefix: string): SubjectColumn[] {
  return names.map((name, i) => ({
    id: `${prefix}_s${i + 1}`,
    name,
    maxScore: 100,
    weight: 1,
  }));
}

function makeStudents(
  subjects: SubjectColumn[],
  raw: Array<[number, string, 'M' | 'F' | '', Array<number | null>, string?]>,
  prefix: string
): StudentRow[] {
  return raw.map(([studentNo, name, gender, vals, remarks], idx) => {
    const scores: Record<string, number | null> = {};
    subjects.forEach((s, sIdx) => {
      scores[s.id] = vals[sIdx] ?? null;
    });
    return {
      id: `${prefix}_st${idx + 1}`,
      studentNo,
      name: name.trim(),
      gender,
      scores,
      remarks: remarks ?? '',
    };
  });
}

export function createInitialSheets(): GradeSheet[] {
  const now = new Date().toISOString();
  const schoolName = 'សាលាអន្តរជាតិ ធានស៊ីន - Tian Xin International School';

  // 1. Grade 1 (6 subjects, 8 students)
  const g1Subjects = makeSubjects(
    [
      'Core English',
      'Listening / Phonics',
      'Writing',
      'Speaking / Reading',
      'Presentation',
      'Arts and Crafts',
    ],
    'g1'
  );
  const g1Sheet: GradeSheet = {
    id: 'sheet_grade1',
    tabName: 'Grade 1 (វិច្ឆិកា)',
    schoolName,
    program: 'English',
    gradeLevel: 'Grade 1',
    examType: 'ប្រចាំខែ',
    month: 'វិច្ឆិកា',
    resultMonth: 'តុលា',
    year: '2026',
    subjectGroupTitle: 'Core Subjects (English)',
    averageMode: 'scored-only',
    passThreshold: 50,
    gradeScale: [...DEFAULT_GRADE_SCALE],
    subjects: g1Subjects,
    students: makeStudents(
      g1Subjects,
      [
        [8, 'Nok Lychang', 'M', [85.5, 88, 88, 85, 79, 89]],
        [1, 'Lim Mengsun', 'M', [83, 90, 70, 95, 90, 85]],
        [3, 'Lim Soknalin', 'F', [68.5, 73, 89, 90, 88, 89]],
        [2, 'Lim Thaithan', 'M', [64.5, 75, 88, 80, 87, 75]],
        [6, 'Chan Sothida', 'F', [64.5, 70, 88, 89, 78, 70]],
        [4, 'Tann Gauchsian', 'F', [50.5, 68, 88, 70, 80, 90]],
        [5, 'Si Seavfu', 'F', [74, 65, 80, 70, 79, 70]],
        [7, 'Sun Visal', 'M', [51.5, 60, 80, 80, 75, 85]],
      ],
      'g1'
    ),
    printConfig: {
      orientation: 'portrait',
      headerLayout: 'moeys-standard',
      academicYear: '២០២៥-២០២៦',
      showKingdomHeader: true,
      showLogo: true,
      showWallBorder: true,
      showRemarksCol: true,
      padToRows: 20,
      highlightTop3: true,
      colorMode: 'branded',
      lunarDateText: 'ថ្ងៃ................ ខែ.......... ឆ្នាំមមី ព.ស. ២៥៧០',
      locationPrefix: 'ធ្វើនៅ................ ថ្ងៃទី......',
      signatureMonth: 'តុលា',
      signatureYear: '2026',
      principalTitle: 'នាយកសាលា',
      principalName: '',
      teacherTitle: 'គ្រូបន្ទុកថ្នាក់',
      teacherName: '',
    },
    updatedAt: now,
  };

  // 2. Grade 3 — Table 1 (5 subjects, 11 students)
  const g3aSubjects = makeSubjects(
    ['Core English', 'Listening / Phonics', 'Writing', 'Speaking / Reading', 'Arts and Crafts'],
    'g3a'
  );
  const g3aSheet: GradeSheet = {
    id: 'sheet_grade3_a',
    tabName: 'Grade 3 (ក្រុម ១)',
    schoolName,
    program: 'English',
    gradeLevel: 'Grade 3',
    examType: 'ប្រចាំខែ',
    month: 'តុលា',
    resultMonth: 'តុលា',
    year: '2026',
    subjectGroupTitle: 'Core Subjects (English)',
    averageMode: 'scored-only',
    passThreshold: 50,
    gradeScale: [...DEFAULT_GRADE_SCALE],
    subjects: g3aSubjects,
    students: makeStudents(
      g3aSubjects,
      [
        [1, 'An Seavling', 'F', [100, null, null, null, null]],
        [2, 'Seang Sokunlima', 'F', [100, 80, 75, 80, 95]],
        [3, 'San Sreypich', 'F', [100, 80, 75, 80, 94]],
        [4, 'Phan Kithmeng', 'M', [100, 75, 70, 80, 95]],
        [5, 'Dook Vireakthun', 'M', [100, 70, 65, 85, 95]],
        [6, 'Lykheang Pichchiny', 'M', [100, 80, 70, 80, 75]],
        [7, 'Meng Sievbouchiev', 'F', [98, 70, 76, 75, 60]],
        [8, 'Makara Ranith', 'M', [96, 65, 60, 75, 60]],
        [9, 'Leng Paochhean', 'M', [96, 65, 60, 75, 60]],
        [10, 'Sek Shieknarya', 'F', [70, 60, 70, 70, 65]],
        [11, 'Hurng Cheunglong', 'M', [92, 60, 55, 75, 50]],
      ],
      'g3a'
    ),
    printConfig: {
      orientation: 'portrait',
      headerLayout: 'moeys-standard',
      academicYear: '២០២៥-២០២៦',
      showKingdomHeader: true,
      showLogo: true,
      showWallBorder: true,
      showRemarksCol: true,
      padToRows: 20,
      highlightTop3: true,
      colorMode: 'branded',
      lunarDateText: 'ថ្ងៃ................ ខែ.......... ឆ្នាំមមី ព.ស. ២៥៧០',
      locationPrefix: 'ធ្វើនៅ................ ថ្ងៃទី......',
      signatureMonth: 'វិច្ឆិកា',
      signatureYear: '2026',
      principalTitle: 'នាយកសាលា',
      principalName: '',
      teacherTitle: 'គ្រូបន្ទុកថ្នាក់',
      teacherName: '',
    },
    updatedAt: now,
  };

  // 3. Grade 3 — Table 2 (6 subjects, 9 students)
  const g3bSubjects = makeSubjects(
    [
      'Core English',
      'Listening / Phonics',
      'Writing',
      'Speaking / Reading',
      'Presentation',
      'Arts and Crafts',
    ],
    'g3b'
  );
  const g3bSheet: GradeSheet = {
    id: 'sheet_grade3_b',
    tabName: 'Grade 3 (ក្រុម ២)',
    schoolName,
    program: 'English',
    gradeLevel: 'Grade 3',
    examType: 'ប្រចាំខែ',
    month: 'តុលា',
    resultMonth: 'តុលា',
    year: '2026',
    subjectGroupTitle: 'Core Subjects (English)',
    averageMode: 'scored-only',
    passThreshold: 50,
    gradeScale: [...DEFAULT_GRADE_SCALE],
    subjects: g3bSubjects,
    students: makeStudents(
      g3bSubjects,
      [
        [1, 'Si Howyi', 'M', [88.37, 95, 78, 95, 90, 85]],
        [2, 'Pheun Chanreaksmey', 'F', [87.5, 89, 80, 85, 83, 95]],
        [3, 'Meng Esoun', 'M', [95.25, 85, 70, 85, 85, 90]],
        [4, 'Nai Socheayana', 'F', [63.25, 85, 88, 90, 95, 85]],
        [5, 'Oeung Meyka', 'F', [89, 78, 90, 88, 85, 75]],
        [6, 'Doun Domres', 'M', [85, 91, 75, 95, 89, 60]],
        [7, 'Lim Aytou', 'F', [76.5, 75, 85, 87, 80, 85]],
        [8, 'Try Chanchesda', 'M', [63.5, 88, 70, 90, 85, 75]],
        [9, 'Khia Jiming', 'M', [36.5, 75, 70, 80, 76, 80]],
      ],
      'g3b'
    ),
    printConfig: {
      orientation: 'portrait',
      headerLayout: 'moeys-standard',
      academicYear: '២០២៥-២០២៦',
      showKingdomHeader: true,
      showLogo: true,
      showWallBorder: true,
      showRemarksCol: true,
      padToRows: 20,
      highlightTop3: true,
      colorMode: 'branded',
      lunarDateText: 'ថ្ងៃ................ ខែ.......... ឆ្នាំមមី ព.ស. ២៥៧០',
      locationPrefix: 'ធ្វើនៅ................ ថ្ងៃទី......',
      signatureMonth: 'វិច្ឆិកា',
      signatureYear: '2026',
      principalTitle: 'នាយកសាលា',
      principalName: '',
      teacherTitle: 'គ្រូបន្ទុកថ្នាក់',
      teacherName: '',
    },
    updatedAt: now,
  };

  // 4. Grade 3 — Table 3 (4 subjects, 20+ students)
  const g3cSubjects = makeSubjects(
    ['Core English', 'Writing', 'Speaking / Reading', 'Presentation'],
    'g3c'
  );
  const g3cSheet: GradeSheet = {
    id: 'sheet_grade3_c',
    tabName: 'Grade 3 (ក្រុម ៣)',
    schoolName,
    program: 'English',
    gradeLevel: 'Grade 3',
    examType: 'ប្រចាំខែ',
    month: 'តុលា',
    resultMonth: 'តុលា',
    year: '2026',
    subjectGroupTitle: 'Core Subjects (English)',
    averageMode: 'scored-only',
    passThreshold: 50,
    gradeScale: [...DEFAULT_GRADE_SCALE],
    subjects: g3cSubjects,
    students: makeStudents(
      g3cSubjects,
      [
        [1, 'Orrng Phanit', 'M', [88.37, 78, 95, 90]],
        [2, 'Oem Kanha', 'F', [87.5, 80, 85, 83]],
        [1, 'Chron Sokunnnita', 'M', [95.25, 70, 85, 85]],
        [1, 'Run Votty', 'F', [63.25, 88, 90, 95]],
        [6, 'Tun Netra', 'F', [89, 90, 88, 85]],
        [7, 'Tuy No', 'M', [85, 75, 95, 89]],
        [8, 'Yi Saret', 'F', [76.5, 85, 87, 80]],
        [9, 'Khoun Vannaren', 'M', [63.5, 70, 90, 85]],
        [10, 'Kan Makara', 'M', [36.5, 70, 80, 76]],
        [10, 'Nhim Sotheary', '', [null, null, null, null]],
        [12, 'Mon Sievlang', '', [null, null, null, null]],
        [13, 'Ley Soktha', '', [null, null, null, null]],
        [14, 'Phal Chansoklydeth', '', [null, null, null, null]],
        [15, 'Ser Naviyah', '', [null, null, null, null]],
        [16, 'Nan Sovannetr', '', [null, null, null, null]],
        [17, 'Mat Rotiyah', '', [null, null, null, null]],
        [18, 'Meas Thidachanmonyroth', '', [null, null, null, null]],
        [19, 'Ban Vannareach', '', [null, null, null, null]],
        [20, 'Eun Dyna', '', [null, null, null, null]],
        [21, 'Seng Sovanna', '', [null, null, null, null]],
      ],
      'g3c'
    ),
    printConfig: {
      orientation: 'portrait',
      headerLayout: 'moeys-standard',
      academicYear: '២០២៥-២០២៦',
      showKingdomHeader: true,
      showLogo: true,
      showWallBorder: true,
      showRemarksCol: true,
      padToRows: 25,
      highlightTop3: true,
      colorMode: 'branded',
      lunarDateText: 'ថ្ងៃ................ ខែ.......... ឆ្នាំមមី ព.ស. ២៥៧០',
      locationPrefix: 'ធ្វើនៅ................ ថ្ងៃទី......',
      signatureMonth: 'វិច្ឆិកា',
      signatureYear: '2026',
      principalTitle: 'នាយកសាលា',
      principalName: '',
      teacherTitle: 'គ្រូបន្ទុកថ្នាក់',
      teacherName: '',
    },
    updatedAt: now,
  };

  // 5. Grade 4 (5 subjects, 7 students)
  const g4Subjects = makeSubjects(
    ['Core English', 'Listening / Phonics', 'Writing', 'Speaking / Reading', 'Arts and Crafts'],
    'g4'
  );
  const g4Sheet: GradeSheet = {
    id: 'sheet_grade4',
    tabName: 'Grade 4 (តុលា)',
    schoolName,
    program: 'English',
    gradeLevel: 'Grade 4',
    examType: 'ប្រចាំខែ',
    month: 'តុលា',
    resultMonth: 'តុលា',
    year: '2026',
    subjectGroupTitle: 'Core Subjects (English)',
    averageMode: 'scored-only',
    passThreshold: 50,
    gradeScale: [...DEFAULT_GRADE_SCALE],
    subjects: g4Subjects,
    students: makeStudents(
      g4Subjects,
      [
        [1, 'Neak Sovanlika', 'F', [100, 95, 95, 95, 95]],
        [2, 'Hurt KimChou', 'F', [100, 95, 95, 94, 95]],
        [3, 'Lykheang Chinchouin', 'M', [100, 95, 93, 95, 95]],
        [4, 'Pril Eifong', 'M', [100, 90, 95, 95, 90]],
        [5, 'Leng Singsing', 'M', [100, 80, 75, 80, 95]],
        [6, 'Chan Kimleang', 'M', [98, 70, 80, 85, 85]],
        [7, 'Oeung Meyly', 'F', [100, 75, 70, 80, 85]],
      ],
      'g4'
    ),
    printConfig: {
      orientation: 'portrait',
      headerLayout: 'moeys-standard',
      academicYear: '២០២៥-២០២៦',
      showKingdomHeader: true,
      showLogo: true,
      showWallBorder: true,
      showRemarksCol: true,
      padToRows: 20,
      highlightTop3: true,
      colorMode: 'branded',
      lunarDateText: 'ថ្ងៃ................ ខែ.......... ឆ្នាំមមី ព.ស. ២៥៧០',
      locationPrefix: 'ធ្វើនៅ................ ថ្ងៃទី......',
      signatureMonth: 'វិច្ឆិកា',
      signatureYear: '2026',
      principalTitle: 'នាយកសាលា',
      principalName: '',
      teacherTitle: 'គ្រូបន្ទុកថ្នាក់',
      teacherName: '',
    },
    updatedAt: now,
  };

  return [g1Sheet, g3aSheet, g3bSheet, g3cSheet, g4Sheet];
}
