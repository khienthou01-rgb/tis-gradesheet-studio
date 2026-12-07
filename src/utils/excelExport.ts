import ExcelJS from 'exceljs';
import type { GradeSheet } from '../types/gradebook';
import { computeSheetResults, formatScore } from './calculations';

function colLetter(colIndex1Based: number): string {
  let col = colIndex1Based;
  let letter = '';
  while (col > 0) {
    const rem = (col - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    col = Math.floor((col - 1) / 26);
  }
  return letter;
}

function sanitizeSheetName(name: string, used: Set<string>): string {
  const cleaned =
    name
      .replace(/[\\/?*[\]:]/g, ' ')
      .trim()
      .slice(0, 28) || 'Sheet';
  let candidate = cleaned;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    candidate = `${cleaned.slice(0, 25)} ${counter}`;
    counter += 1;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function buildGradeFormula(avgRef: string, sheet: GradeSheet): string {
  const sorted = [...sheet.gradeScale].sort((a, b) => b.minAverage - a.minAverage);
  if (sorted.length === 0) return '""';
  let expr = `"${sorted[sorted.length - 1].grade}"`;
  for (let i = sorted.length - 2; i >= 0; i -= 1) {
    expr = `IF(${avgRef}>=${sorted[i].minAverage},"${sorted[i].grade}",${expr})`;
  }
  return `IF(ISNUMBER(${avgRef}),${expr},"")`;
}

async function fetchLogoBytes(): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch('/tis-logo.png');
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

function addGradeSheetToWorkbook(
  workbook: ExcelJS.Workbook,
  sheet: GradeSheet,
  usedNames: Set<string>,
  logoImageId: number | null
): void {
  const { rows, summary } = computeSheetResults(sheet);
  const wsName = sanitizeSheetName(sheet.tabName || sheet.gradeLevel, usedNames);
  const isPortrait = (sheet.printConfig.orientation || 'portrait') === 'portrait';
  const showRemarksCol = sheet.printConfig.showRemarksCol ?? true;

  const ws = workbook.addWorksheet(wsName, {
    pageSetup: {
      paperSize: 9, // A4
      orientation: isPortrait ? 'portrait' : 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      horizontalCentered: true,
      margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.15, footer: 0.15 },
    },
  });

  const subjCount = Math.max(sheet.subjects.length, 1);
  const firstSubjCol = 4;
  const lastSubjCol = 3 + subjCount;
  const totalCol = lastSubjCol + 1;
  const avgCol = lastSubjCol + 2;
  const rankCol = lastSubjCol + 3;
  const gradeCol = lastSubjCol + 4;
  const remarksCol = showRemarksCol ? lastSubjCol + 5 : -1;
  const totalCols = showRemarksCol ? remarksCol : gradeCol;

  const moulFont = 'Khmer OS Muol Light';
  const bodyFont = 'Khmer OS Siemreap';
  const academicYear = sheet.printConfig.academicYear || '២០២៥-២០២៦';

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FF1E293B' } },
    left: { style: 'thin', color: { argb: 'FF1E293B' } },
    bottom: { style: 'thin', color: { argb: 'FF1E293B' } },
    right: { style: 'thin', color: { argb: 'FF1E293B' } },
  };

  ws.getColumn(1).width = isPortrait ? 4.8 : 6;
  ws.getColumn(2).width = isPortrait ? 21 : 26;
  ws.getColumn(3).width = isPortrait ? 5.5 : 7;
  for (let c = firstSubjCol; c <= lastSubjCol; c += 1) {
    ws.getColumn(c).width = isPortrait ? 9.5 : 13;
  }
  ws.getColumn(totalCol).width = isPortrait ? 8.5 : 11;
  ws.getColumn(avgCol).width = isPortrait ? 8.5 : 11;
  ws.getColumn(rankCol).width = isPortrait ? 8.5 : 11;
  ws.getColumn(gradeCol).width = isPortrait ? 7 : 9;
  if (showRemarksCol) {
    ws.getColumn(remarksCol).width = isPortrait ? 9 : 14;
  }

  let curRow = 1;

  // Embed real TIS logo cleanly at top-left of worksheet when enabled
  if (logoImageId !== null && sheet.printConfig.showLogo) {
    ws.addImage(logoImageId, {
      tl: { col: 0.15, row: sheet.printConfig.showKingdomHeader ? 1.2 : 0.15 },
      ext: { width: 64, height: 64 },
    });
  }

  // National Motto (Cambodian Official Standard)
  if (sheet.printConfig.showKingdomHeader) {
    ws.mergeCells(curRow, 1, curRow, totalCols);
    const k1 = ws.getCell(curRow, 1);
    k1.value = 'ព្រះរាជាណាចក្រកម្ពុជា';
    k1.font = { name: moulFont, size: 11.5, bold: false, color: { argb: 'FF1E1B4B' } };
    k1.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(curRow).height = 24;
    curRow += 1;

    ws.mergeCells(curRow, 1, curRow, totalCols);
    const k2 = ws.getCell(curRow, 1);
    k2.value = 'ជាតិ សាសនា ព្រះមហាក្សត្រ';
    k2.font = { name: moulFont, size: 10.5, bold: false, color: { argb: 'FF1E1B4B' } };
    k2.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(curRow).height = 22;
    curRow += 1;
  }

  // School Name
  ws.mergeCells(curRow, 1, curRow, totalCols);
  const schoolCell = ws.getCell(curRow, 1);
  schoolCell.value = sheet.schoolName;
  schoolCell.font = { name: moulFont, size: 11, bold: false, color: { argb: 'FF3A0B2E' } };
  schoolCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(curRow).height = 26;
  curRow += 1;

  // Document Title (Khmer OS Muol Light)
  ws.mergeCells(curRow, 1, curRow, totalCols);
  const titleCell = ws.getCell(curRow, 1);
  titleCell.value =
    sheet.examType === 'ប្រចាំខែ'
      ? `តារាងស្រង់ពិន្ទុប្រចាំខែ ${sheet.month} ឆ្នាំ ${sheet.year} - ${sheet.gradeLevel}`
      : `តារាងស្រង់ពិន្ទុ${sheet.examType} ឆ្នាំ ${sheet.year} - ${sheet.gradeLevel}`;
  titleCell.font = { name: moulFont, size: 12, bold: false, color: { argb: 'FF3A0B2E' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(curRow).height = 26;
  curRow += 1;

  // Summary Subtitle (Khmer OS Siemreap)
  ws.mergeCells(curRow, 1, curRow, totalCols);
  const subCell = ws.getCell(curRow, 1);
  subCell.value = `ឆ្នាំសិក្សា ${academicYear}   •   លទ្ធផលខែ ${sheet.resultMonth} ${sheet.year}   •   សិស្សសរុប: ${summary.totalStudents} នាក់ (ប្រុស: ${summary.maleCount} នាក់, ស្រី: ${summary.femaleCount} នាក់)`;
  subCell.font = { name: bodyFont, size: 9.5, bold: true, color: { argb: 'FF1E293B' } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(curRow).height = 22;
  curRow += 1;

  ws.getRow(curRow).height = 8;
  curRow += 1;

  // Grouped Headers
  const headerRow1 = curRow;
  const headerRow2 = curRow + 1;
  ws.getRow(headerRow1).height = 24;
  ws.getRow(headerRow2).height = 30;

  ws.mergeCells(headerRow1, 1, headerRow2, 1);
  ws.getCell(headerRow1, 1).value = 'ល.រ';

  ws.mergeCells(headerRow1, 2, headerRow2, 2);
  ws.getCell(headerRow1, 2).value = 'គោត្តនាម និង នាម';

  ws.mergeCells(headerRow1, 3, headerRow2, 3);
  ws.getCell(headerRow1, 3).value = 'ភេទ';

  ws.mergeCells(headerRow1, firstSubjCol, headerRow1, lastSubjCol);
  ws.getCell(headerRow1, firstSubjCol).value = sheet.subjectGroupTitle || 'Core Subjects';

  ws.mergeCells(headerRow1, totalCol, headerRow1, gradeCol);
  ws.getCell(headerRow1, totalCol).value = 'លទ្ធផល';

  if (showRemarksCol) {
    ws.mergeCells(headerRow1, remarksCol, headerRow2, remarksCol);
    ws.getCell(headerRow1, remarksCol).value = 'ផ្សេងៗ';
  }

  sheet.subjects.forEach((subj, idx) => {
    ws.getCell(headerRow2, firstSubjCol + idx).value = subj.name;
  });
  ws.getCell(headerRow2, totalCol).value = 'ពិន្ទុសរុប';
  ws.getCell(headerRow2, avgCol).value = 'មធ្យមភាគ';
  ws.getCell(headerRow2, rankCol).value = 'ចំណាត់ថ្នាក់';
  ws.getCell(headerRow2, gradeCol).value = 'និទ្ទេស';

  const isBranded = sheet.printConfig.colorMode !== 'formal-bw';
  const topHeaderFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: isBranded ? 'FFFCE7F3' : 'FFE2E8F0' },
  };
  const topResultFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: isBranded ? 'FFFDE68A' : 'FFCBD5E1' },
  };
  const subHeaderFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: isBranded ? 'FFFDF2F8' : 'FFF1F5F9' },
  };
  const resultHeaderFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: isBranded ? 'FFFEF3C7' : 'FFE2E8F0' },
  };

  for (let r = headerRow1; r <= headerRow2; r += 1) {
    for (let c = 1; c <= totalCols; c += 1) {
      const cell = ws.getCell(r, c);
      const isTopRow = r === headerRow1;
      cell.font = {
        name: bodyFont,
        size: isPortrait ? 9.5 : 10,
        bold: true,
        color: { argb: isBranded ? 'FF3A0B2E' : 'FF0F172A' },
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = thinBorder;
      if (isTopRow) {
        cell.fill = c >= totalCol && c <= gradeCol ? topResultFill : topHeaderFill;
      } else {
        cell.fill = c >= totalCol && c <= gradeCol ? resultHeaderFill : subHeaderFill;
      }
    }
  }

  // Student Rows
  const startRow = headerRow2 + 1;
  const paddedRowCount = Math.max(rows.length, sheet.printConfig.padToRows || 0, 1);
  const endStudentRow = startRow + Math.max(rows.length - 1, 0);
  const firstSubjLetter = colLetter(firstSubjCol);
  const lastSubjLetter = colLetter(lastSubjCol);
  const avgLetter = colLetter(avgCol);

  const hasUniformWeightsAndMax =
    sheet.subjects.length > 0 &&
    sheet.subjects.every((s) => s.weight === 1 && s.maxScore === 100);

  for (let i = 0; i < paddedRowCount; i += 1) {
    const rowIdx = startRow + i;
    const excelRow = ws.getRow(rowIdx);
    excelRow.height = paddedRowCount <= 14 ? 26 : 21;

    const computed = rows[i];
    if (computed) {
      const st = computed.student;
      ws.getCell(rowIdx, 1).value = st.studentNo;
      ws.getCell(rowIdx, 2).value = st.name;
      ws.getCell(rowIdx, 3).value = st.gender;

      sheet.subjects.forEach((subj, sIdx) => {
        const val = st.scores[subj.id];
        if (val !== null && val !== undefined && !Number.isNaN(val)) {
          ws.getCell(rowIdx, firstSubjCol + sIdx).value = val;
        }
      });

      const subjRange = `${firstSubjLetter}${rowIdx}:${lastSubjLetter}${rowIdx}`;
      const avgCellRef = `${avgLetter}${rowIdx}`;
      const rankRange = `$${avgLetter}$${startRow}:$${avgLetter}$${endStudentRow}`;

      ws.getCell(rowIdx, totalCol).value = {
        formula: `IF(COUNT(${subjRange})>0,SUM(${subjRange}),"")`,
        result: computed.total ?? '',
      };

      if (hasUniformWeightsAndMax) {
        const avgFormula =
          sheet.averageMode === 'all-subjects'
            ? `IF(COUNT(${subjRange})>0,ROUND(SUM(${subjRange})/${sheet.subjects.length},2),"")`
            : `IF(COUNT(${subjRange})>0,ROUND(AVERAGE(${subjRange}),2),"")`;
        ws.getCell(rowIdx, avgCol).value = {
          formula: avgFormula,
          result: computed.average ?? '',
        };
      } else {
        ws.getCell(rowIdx, avgCol).value = computed.average ?? '';
      }

      ws.getCell(rowIdx, rankCol).value = {
        formula: `IF(ISNUMBER(${avgCellRef}),RANK(${avgCellRef},${rankRange}),"")`,
        result: computed.rank ?? '',
      };

      ws.getCell(rowIdx, gradeCol).value = {
        formula: buildGradeFormula(avgCellRef, sheet),
        result: computed.average !== null ? computed.grade : '',
      };

      if (showRemarksCol) {
        ws.getCell(rowIdx, remarksCol).value = st.remarks || '';
      }
    } else {
      ws.getCell(rowIdx, 1).value = i + 1;
    }

    const isTop3 =
      computed &&
      computed.rank !== null &&
      computed.rank <= 3 &&
      sheet.printConfig.highlightTop3 &&
      isBranded;
    const isEven = i % 2 === 1;

    for (let c = 1; c <= totalCols; c += 1) {
      const cell = ws.getCell(rowIdx, c);
      cell.border = thinBorder;
      cell.font = {
        name: c >= firstSubjCol && c <= gradeCol ? 'Times New Roman' : bodyFont,
        size: isPortrait ? 10 : 10.5,
        bold:
          c === totalCol ||
          c === avgCol ||
          c === rankCol ||
          c === gradeCol ||
          Boolean(isTop3 && c === 2),
        color: { argb: 'FF0F172A' },
      };
      cell.alignment = {
        horizontal: c === 2 || (showRemarksCol && c === remarksCol) ? 'left' : 'center',
        vertical: 'middle',
      };
      if (c === avgCol && computed?.average !== null) {
        cell.numFmt = '0.00';
      }
      if (isTop3) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFFBEB' },
        };
      } else if (isEven) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8FAFC' },
        };
      }
    }
  }

  // Footer summary row
  const footerRow = startRow + paddedRowCount;
  ws.mergeCells(footerRow, 1, footerRow, totalCols);
  const fCell = ws.getCell(footerRow, 1);
  const unscoredSuffix =
    summary.unscoredStudentsCount > 0
      ? `   •   មិនទាន់មានពិន្ទុ: ${summary.unscoredStudentsCount} នាក់`
      : '';
  fCell.value = `បញ្ឈប់បញ្ជីត្រឹមលេខរៀងទី ${summary.totalStudents} នាក់   •   សិស្សជាប់មធ្យមភាគ (≥${sheet.passThreshold}): ${summary.passedCount} នាក់   •   សិស្សធ្លាក់មធ្យមភាគ (<${sheet.passThreshold}): ${summary.failedCount} នាក់${unscoredSuffix}`;
  fCell.font = { name: bodyFont, size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
  fCell.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(footerRow).height = 24;

  // Cambodian Official Signature Block
  const sigRow1 = footerRow + 2;
  const sigRow2 = footerRow + 3;
  const sigRow3 = footerRow + 4;
  const rightStartCol = Math.max(4, Math.floor(totalCols * 0.52));

  ws.mergeCells(sigRow1, rightStartCol, sigRow1, totalCols);
  ws.getCell(sigRow1, rightStartCol).value = sheet.printConfig.lunarDateText;
  ws.getCell(sigRow1, rightStartCol).font = { name: bodyFont, size: 9.5 };
  ws.getCell(sigRow1, rightStartCol).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(sigRow2, rightStartCol, sigRow2, totalCols);
  ws.getCell(sigRow2, rightStartCol).value =
    `${sheet.printConfig.locationPrefix} ខែ ${sheet.printConfig.signatureMonth} ឆ្នាំ ${sheet.printConfig.signatureYear}`;
  ws.getCell(sigRow2, rightStartCol).font = { name: bodyFont, size: 9.5 };
  ws.getCell(sigRow2, rightStartCol).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(sigRow3, rightStartCol, sigRow3, totalCols);
  ws.getCell(sigRow3, rightStartCol).value = sheet.printConfig.teacherTitle || 'គ្រូបន្ទុកថ្នាក់';
  ws.getCell(sigRow3, rightStartCol).font = { name: moulFont, size: 10, bold: false };
  ws.getCell(sigRow3, rightStartCol).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(sigRow2, 1, sigRow2, 3);
  ws.getCell(sigRow2, 1).value = 'បានឃើញ និងឯកភាព';
  ws.getCell(sigRow2, 1).font = { name: bodyFont, size: 9.5 };
  ws.getCell(sigRow2, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(sigRow3, 1, sigRow3, 3);
  ws.getCell(sigRow3, 1).value = sheet.printConfig.principalTitle || 'នាយកសាលា';
  ws.getCell(sigRow3, 1).font = { name: moulFont, size: 10, bold: false };
  ws.getCell(sigRow3, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.getRow(sigRow1).height = 20;
  ws.getRow(sigRow2).height = 20;
  ws.getRow(sigRow3).height = 24;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSheetsToExcel(sheets: GradeSheet[], fileBaseName: string): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TIS GradeSheet Studio';
  workbook.created = new Date();
  const usedNames = new Set<string>();

  const logoBytes = await fetchLogoBytes();
  const logoImageId = logoBytes
    ? workbook.addImage({ buffer: logoBytes, extension: 'png' })
    : null;

  for (const sheet of sheets) {
    addGradeSheetToWorkbook(workbook, sheet, usedNames, logoImageId);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `${fileBaseName}.xlsx`);
}

export function exportSheetToCsv(sheet: GradeSheet): void {
  const { rows, summary } = computeSheetResults(sheet);
  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };

  const lines: string[] = [];
  lines.push(escapeCsv(sheet.schoolName));
  lines.push(escapeCsv(`តារាងស្រង់ពិន្ទុប្រចាំខែ ${sheet.month} - ${sheet.gradeLevel}`));
  lines.push(
    escapeCsv(
      `លទ្ធផលខែ ${sheet.resultMonth} ${sheet.year}   សិស្សសរុប: ${summary.totalStudents} នាក់   ប្រុស: ${summary.maleCount} នាក់   ស្រី: ${summary.femaleCount} នាក់`
    )
  );
  lines.push('');

  const header = [
    'ល.រ',
    'គោត្តនាម និង នាម',
    'ភេទ',
    ...sheet.subjects.map((s) => s.name),
    'ពិន្ទុសរុប',
    'មធ្យមភាគ',
    'ចំណាត់ថ្នាក់',
    'និទ្ទេស',
    'ផ្សេងៗ',
  ];
  lines.push(header.map(escapeCsv).join(','));

  for (const r of rows) {
    const line = [
      r.student.studentNo,
      r.student.name,
      r.student.gender,
      ...sheet.subjects.map((s) => formatScore(r.student.scores[s.id])),
      r.total !== null ? formatScore(r.total) : '',
      r.average !== null ? r.average.toFixed(2) : '',
      r.rank ?? '',
      r.average !== null ? r.grade : '',
      r.student.remarks,
    ];
    lines.push(line.map(escapeCsv).join(','));
  }

  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `TIS_${sheet.gradeLevel}_${sheet.month}_${sheet.year}.csv`);
}

export function exportWorkspaceJson(sheets: GradeSheet[]): void {
  const payload = {
    app: 'TIS GradeSheet Studio',
    version: 2,
    exportedAt: new Date().toISOString(),
    sheets,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `TIS_GradeSheets_Backup_${dateStr}.json`);
}
