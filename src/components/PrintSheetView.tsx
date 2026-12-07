import React, { useState } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import type { GradeSheet, PrintConfig } from '../types/gradebook';
import { computeSheetResults, formatAvg, formatScore, KHMER_MONTHS } from '../utils/calculations';

interface PrintSheetViewProps {
  activeSheet: GradeSheet;
  allSheets: GradeSheet[];
  onUpdatePrintConfig: (patch: Partial<PrintConfig>) => void;
  onExportExcel: (sheets: GradeSheet[], filename: string) => void;
}

/* Convert ASCII digits to Khmer digits for cohesive Khmer OS Muol Light official titles */
function toKhmerDigits(input: string): string {
  const map = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return input.replace(/[0-9]/g, (d) => map[Number(d)]);
}

/* Crisp vector Khmer Tacteing ornamental divider under National Motto */
const KhmerOrnamentDivider: React.FC<{ color: string }> = ({ color }) => (
  <div className="flex justify-center my-1" aria-hidden="true">
    <svg width="144" height="14" viewBox="0 0 144 14" fill="none">
      <path d="M4 7H53" stroke={color} strokeWidth="1.1" strokeLinecap="round" />
      <path d="M91 7H140" stroke={color} strokeWidth="1.1" strokeLinecap="round" />
      <path d="M72 1.2L77.5 7L72 12.8L66.5 7L72 1.2Z" fill={color} />
      <path d="M60 3.5L63.5 7L60 10.5L56.5 7L60 3.5Z" stroke={color} strokeWidth="1.1" fill="none" />
      <path d="M84 3.5L87.5 7L84 10.5L80.5 7L84 3.5Z" stroke={color} strokeWidth="1.1" fill="none" />
    </svg>
  </div>
);

const SingleOfficialPage: React.FC<{ sheet: GradeSheet }> = ({ sheet }) => {
  const { rows, summary } = computeSheetResults(sheet);
  const cfg = sheet.printConfig;
  const isPortrait = cfg.orientation !== 'landscape';
  const isBranded = cfg.colorMode === 'branded';
  const headerLayout = cfg.headerLayout ?? 'moeys-standard';
  const showWallBorder = cfg.showWallBorder ?? true;
  const showRemarksCol = cfg.showRemarksCol ?? true;
  const academicYear = cfg.academicYear || '២០២៥-២០២៦';
  const paddedCount = Math.max(rows.length, cfg.padToRows || 0);
  const subjCount = sheet.subjects.length;

  // Split bilingual school name cleanly if separated by " - "
  const schoolParts = sheet.schoolName.split(' - ');
  const schoolNameKh = schoolParts[0]?.trim() || 'សាលាអន្តរជាតិ ធានស៊ីន';
  const schoolNameEn = schoolParts[1]?.trim() || 'Tian Xin International School';

  // Smart auto-scaling for Classroom Wall Readability (tested 1-page A4 fit from 5 up to 30 rows!):
  const isCompactMode = paddedCount >= 24;
  const density =
    paddedCount <= 12
      ? {
          rowPad: 'py-[9px]',
          cellText: isPortrait ? 'text-[13px]' : 'text-[13.5px]',
          nameText: isPortrait ? 'text-[13px]' : 'text-[13.5px]',
          headerText: isPortrait ? 'text-[11px]' : 'text-[11.5px]',
          subjHeaderText: isPortrait
            ? subjCount >= 6
              ? 'text-[9.5px]'
              : 'text-[10.5px]'
            : 'text-[11px]',
          logoSize: 'w-[80px] h-[80px]',
          sigSpace: 'h-20',
          sigMargin: 'mt-6',
        }
      : paddedCount <= 18
        ? {
            rowPad: 'py-[6.5px]',
            cellText: isPortrait ? 'text-[12px]' : 'text-[12.5px]',
            nameText: isPortrait ? 'text-[12px]' : 'text-[12.5px]',
            headerText: isPortrait ? 'text-[10.5px]' : 'text-[11px]',
            subjHeaderText: isPortrait
              ? subjCount >= 6
                ? 'text-[9.5px]'
                : 'text-[10px]'
              : 'text-[10.5px]',
            logoSize: 'w-[76px] h-[76px]',
            sigSpace: 'h-16',
            sigMargin: 'mt-5',
          }
        : paddedCount <= 23
          ? {
              rowPad: 'py-[4.5px]',
              cellText: isPortrait ? 'text-[11.5px]' : 'text-[12px]',
              nameText: isPortrait ? 'text-[11.5px]' : 'text-[12px]',
              headerText: isPortrait ? 'text-[10.5px]' : 'text-[11px]',
              subjHeaderText: isPortrait
                ? subjCount >= 6
                  ? 'text-[9px]'
                  : 'text-[9.5px]'
                : 'text-[10px]',
              logoSize: 'w-[74px] h-[74px]',
              sigSpace: 'h-14',
              sigMargin: 'mt-4',
            }
          : {
              rowPad: paddedCount >= 28 ? 'py-[1.5px]' : 'py-[2.5px]',
              cellText: isPortrait ? 'text-[10.5px]' : 'text-[11px]',
              nameText: isPortrait ? 'text-[10.5px]' : 'text-[11px]',
              headerText: isPortrait ? 'text-[10px]' : 'text-[10.5px]',
              subjHeaderText: isPortrait ? 'text-[8.5px]' : 'text-[9.5px]',
              logoSize: 'w-[66px] h-[66px]',
              sigSpace: 'h-10',
              sigMargin: 'mt-3',
            };

  const medalForRank = (rank: number | null) => {
    if (!cfg.highlightTop3 || !isBranded || rank === null) return null;
    if (rank === 1) return 'bg-amber-200 text-[#3A0B2E] border-[1.5px] border-amber-600';
    if (rank === 2) return 'bg-slate-200 text-slate-900 border-[1.5px] border-slate-500';
    if (rank === 3) return 'bg-orange-200 text-orange-950 border-[1.5px] border-orange-500';
    return null;
  };

  return (
    <div
      className={`print-page mx-auto bg-white font-official flex flex-col justify-between ${
        isPortrait
          ? 'print-page-portrait w-[794px] min-h-[1123px] p-4'
          : 'print-page-landscape w-[1123px] min-h-[794px] p-5'
      } ${showWallBorder ? '' : 'rounded-xl border border-slate-200'}`}
    >
      {/* Classroom Wall-Posting Classic Official Double Frame — stretches full A4 height */}
      <div
        className={`flex-1 flex flex-col justify-between ${
          showWallBorder
            ? isBranded
              ? 'border-[3px] border-[#3A0B2E] p-[3.5px]'
              : 'border-[2.5px] border-slate-950 p-[3.5px]'
            : ''
        }`}
      >
        <div
          className={`flex-1 flex flex-col justify-between ${
            showWallBorder
              ? isBranded
                ? 'border-[1.2px] border-[#C98A1B] px-5 py-4 print:px-4 print:py-3.5'
                : 'border border-slate-700 px-5 py-4 print:px-4 print:py-3.5'
              : ''
          }`}
        >
          {/* TOP SECTION: Official Header + Table */}
          <div>
            {headerLayout === 'moeys-standard' ? (
              /* ==============================================================
               * CAMBODIAN OFFICIAL ADMINISTRATIVE HEADER (MoEYS Standard)
               * ============================================================*/
              <div className="mb-3.5">
                {/* Row 1: National Motto Centered */}
                {cfg.showKingdomHeader && (
                  <div className="text-center">
                    <div
                      className={`font-moul text-[16px] ${
                        isBranded ? 'text-[#1E1B4B]' : 'text-slate-950'
                      }`}
                    >
                      ព្រះរាជាណាចក្រកម្ពុជា
                    </div>
                    <div
                      className={`font-moul text-[14.5px] -mt-0.5 ${
                        isBranded ? 'text-[#1E1B4B]' : 'text-slate-950'
                      }`}
                    >
                      ជាតិ សាសនា ព្រះមហាក្សត្រ
                    </div>
                    <KhmerOrnamentDivider color={isBranded ? '#C98A1B' : '#0F172A'} />
                  </div>
                )}

                {/* Row 2: Left Official School Identity (Larger TIS Logo + School Name) */}
                <div className={`flex items-center justify-between ${isCompactMode ? 'mt-0 mb-1' : 'mt-0.5 mb-2'}`}>
                  <div className="flex items-center gap-3">
                    {cfg.showLogo && (
                      <img
                        src="/tis-logo.png"
                        alt="TIS Logo"
                        className={`${density.logoSize} object-contain shrink-0`}
                      />
                    )}
                    <div className="leading-snug">
                      <div
                        className={`font-moul text-[14px] ${
                          isBranded ? 'text-[#3A0B2E]' : 'text-slate-950'
                        }`}
                      >
                        {schoolNameKh}
                      </div>
                      <div
                        className="text-[12px] font-bold tracking-wide text-slate-800 mt-0.5"
                        style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                      >
                        {schoolNameEn}
                      </div>
                      <div
                        className={`h-[2px] w-48 mt-1 ${
                          isBranded
                            ? 'bg-gradient-to-r from-[#E5007E] via-[#C98A1B] to-transparent'
                            : 'bg-slate-900'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Right Academic Year & Class Box */}
                  <div
                    className={`text-right text-[12px] leading-relaxed px-3 py-1.5 rounded-lg ${
                      isBranded
                        ? 'bg-pink-50/70 border border-pink-200/80 text-slate-900'
                        : 'border border-slate-400 text-slate-950'
                    }`}
                  >
                    <div>
                      ឆ្នាំសិក្សា៖ <span className="font-official-bold">{academicYear}</span>
                    </div>
                    <div>
                      កម្រិតថ្នាក់៖{' '}
                      <span
                        className={`font-official-bold text-[13px] ${
                          isBranded ? 'text-[#E5007E]' : 'text-slate-950'
                        }`}
                      >
                        {sheet.gradeLevel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row 3: Centered Prominent Official Document Title */}
                <div className="text-center mt-1">
                  <h1
                    className={`font-moul text-[17.5px] ${
                      isBranded ? 'text-[#3A0B2E]' : 'text-slate-950'
                    }`}
                  >
                    {sheet.examType === 'ប្រចាំខែ'
                      ? `តារាងស្រង់ពិន្ទុប្រចាំខែ ${sheet.month} ឆ្នាំ ${toKhmerDigits(sheet.year)}`
                      : `តារាងស្រង់ពិន្ទុ${sheet.examType} ឆ្នាំ ${toKhmerDigits(sheet.year)}`}
                  </h1>

                  <p className="text-[12.5px] text-slate-900 mt-1">
                    លទ្ធផលខែ <span className="font-official-bold">{sheet.resultMonth} {sheet.year}</span>
                    <span className="mx-2 text-slate-400">•</span>
                    ថ្នាក់៖ <span className="font-official-bold">{sheet.gradeLevel}</span>
                    <span className="mx-2 text-slate-400">•</span>
                    សិស្សសរុប៖{' '}
                    <span className="font-official-bold tabular-nums">{summary.totalStudents}</span> នាក់
                    {' '}(ប្រុស៖{' '}
                    <span className="font-official-bold tabular-nums">{summary.maleCount}</span> នាក់, ស្រី៖{' '}
                    <span className="font-official-bold tabular-nums">{summary.femaleCount}</span> នាក់)
                  </p>
                </div>
              </div>
            ) : (
              /* ==============================================================
               * CENTERED TIS SCHOOL HEADER (Alternative)
               * ============================================================*/
              <div className="mb-3.5">
                {cfg.showKingdomHeader && (
                  <div className="text-center mb-1">
                    <div className="font-moul text-[15.5px] text-slate-950">
                      ព្រះរាជាណាចក្រកម្ពុជា
                    </div>
                    <div className="font-moul text-[14px] text-slate-950">
                      ជាតិ សាសនា ព្រះមហាក្សត្រ
                    </div>
                    <KhmerOrnamentDivider color={isBranded ? '#C98A1B' : '#0F172A'} />
                  </div>
                )}

                <div className="relative flex items-center justify-center">
                  {cfg.showLogo && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2">
                      <img
                        src="/tis-logo.png"
                        alt="TIS Logo"
                        className="w-[80px] h-[80px] object-contain"
                      />
                    </div>
                  )}
                  <div className="text-center px-22">
                    <div
                      className={`font-moul text-[15.5px] ${
                        isBranded ? 'text-[#3A0B2E]' : 'text-slate-950'
                      }`}
                    >
                      {schoolNameKh}
                    </div>
                    <div
                      className="text-[12.5px] font-bold text-slate-700"
                      style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                    >
                      {schoolNameEn}
                    </div>
                    <h1
                      className={`font-moul text-[16.5px] mt-1 ${
                        isBranded ? 'text-[#B80066]' : 'text-slate-950'
                      }`}
                    >
                      {sheet.examType === 'ប្រចាំខែ'
                        ? `តារាងស្រង់ពិន្ទុប្រចាំខែ ${sheet.month} - ${sheet.gradeLevel}`
                        : `តារាងស្រង់ពិន្ទុ${sheet.examType} - ${sheet.gradeLevel}`}
                    </h1>
                    <p className="text-[12px] text-slate-900 mt-1">
                      ឆ្នាំសិក្សា {academicYear} • លទ្ធផលខែ {sheet.resultMonth} {sheet.year} •
                      សិស្សសរុប៖ <strong className="tabular-nums">{summary.totalStudents}</strong> នាក់
                      (ប្រុស <strong className="tabular-nums">{summary.maleCount}</strong> / ស្រី{' '}
                      <strong className="tabular-nums">{summary.femaleCount}</strong>)
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Official Wall-Readable Standard Score Table */}
            <table
              className={`print-table w-full ${
                isPortrait ? 'table-fixed' : ''
              } leading-tight`}
            >
              <thead>
                <tr
                  className={
                    isBranded ? 'bg-[#FCE7F3] text-[#3A0B2E]' : 'bg-slate-200 text-slate-950'
                  }
                >
                  <th
                    rowSpan={2}
                    className={`${isPortrait ? 'w-[28px]' : 'w-10'} py-2 px-0.5 text-center font-official-bold ${density.headerText}`}
                  >
                    ល.រ
                  </th>
                  <th
                    rowSpan={2}
                    className={`${
                      isPortrait
                        ? showRemarksCol
                          ? subjCount <= 5
                            ? 'w-[144px]'
                            : 'w-[122px]'
                          : 'w-[158px]'
                        : 'min-w-[180px]'
                    } py-2 px-2 text-center font-official-bold ${density.headerText}`}
                  >
                    គោត្តនាម និង នាម
                  </th>
                  <th
                    rowSpan={2}
                    className={`${isPortrait ? 'w-[28px]' : 'w-11'} py-2 px-0.5 text-center font-official-bold ${density.headerText}`}
                  >
                    ភេទ
                  </th>
                  <th
                    colSpan={Math.max(subjCount, 1)}
                    className={`py-1.5 px-1 text-center font-official-bold ${density.headerText}`}
                  >
                    {sheet.subjectGroupTitle}
                  </th>
                  <th
                    colSpan={4}
                    className={`py-1.5 px-1 text-center font-official-bold ${density.headerText} ${
                      isBranded ? 'bg-[#FDE68A] text-[#3A0B2E]' : 'bg-slate-300 text-slate-950'
                    }`}
                  >
                    លទ្ធផល
                  </th>
                  {showRemarksCol && (
                    <th
                      rowSpan={2}
                      className={`${isPortrait ? 'w-[38px]' : 'w-24'} py-2 px-0.5 text-center font-official-bold text-[10px]`}
                    >
                      ផ្សេងៗ
                    </th>
                  )}
                </tr>

                <tr
                  className={
                    isBranded ? 'bg-[#FDF2F8] text-[#3A0B2E]' : 'bg-slate-100 text-slate-950'
                  }
                >
                  {sheet.subjects.map((subj) => (
                    <th
                      key={subj.id}
                      className={`py-2 px-0.5 text-center font-bold leading-[1.2] ${density.subjHeaderText}`}
                      style={{
                        fontFamily: "'Times New Roman', 'Khmer OS Siemreap', 'Siemreap', serif",
                      }}
                    >
                      {subj.name}
                    </th>
                  ))}
                  <th
                    className={`${isPortrait ? 'w-[45px]' : 'w-16'} py-2 px-0.5 text-center font-official-bold text-[9.5px] leading-[1.25] ${
                      isBranded ? 'bg-[#FEF3C7] text-[#3A0B2E]' : 'bg-slate-200/70'
                    }`}
                  >
                    ពិន្ទុសរុប
                  </th>
                  <th
                    className={`${isPortrait ? 'w-[48px]' : 'w-16'} py-2 px-0.5 text-center font-official-bold text-[9.5px] leading-[1.25] ${
                      isBranded ? 'bg-[#FEF3C7] text-[#3A0B2E]' : 'bg-slate-200/70'
                    }`}
                  >
                    មធ្យមភាគ
                  </th>
                  <th
                    className={`${isPortrait ? 'w-[42px]' : 'w-16'} py-2 px-0.5 text-center font-official-bold text-[9.5px] leading-[1.25] ${
                      isBranded ? 'bg-[#FEF3C7] text-[#3A0B2E]' : 'bg-slate-200/70'
                    }`}
                  >
                    ចំណាត់ថ្នាក់
                  </th>
                  <th
                    className={`${isPortrait ? 'w-[34px]' : 'w-14'} py-2 px-0.5 text-center font-official-bold text-[9.5px] leading-[1.25] ${
                      isBranded ? 'bg-[#FEF3C7] text-[#3A0B2E]' : 'bg-slate-200/70'
                    }`}
                  >
                    និទ្ទេស
                  </th>
                </tr>
              </thead>

              <tbody>
                {Array.from({ length: paddedCount }, (_, idx) => {
                  const row = rows[idx];
                  const isTop3 =
                    Boolean(row) &&
                    row.rank !== null &&
                    row.rank <= 3 &&
                    cfg.highlightTop3 &&
                    isBranded;
                  const medalCls = row ? medalForRank(row.rank) : null;

                  return (
                    <tr
                      key={row ? row.student.id : `pad-${idx}`}
                      className={
                        isTop3
                          ? 'bg-[#FFFBEB]'
                          : idx % 2 === 1
                            ? 'bg-slate-50/70'
                            : 'bg-white'
                      }
                    >
                      <td
                        className={`${density.rowPad} ${density.cellText} px-0.5 text-center tabular-nums font-semibold text-slate-800`}
                        style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                      >
                        {row ? row.student.studentNo : idx + 1}
                      </td>
                      <td
                        className={`${density.rowPad} ${density.nameText} px-2 text-left truncate ${
                          isTop3 ? 'font-bold text-[#3A0B2E]' : 'font-semibold text-slate-950'
                        }`}
                        style={{
                          fontFamily: "'Times New Roman', 'Khmer OS Siemreap', 'Siemreap', serif",
                        }}
                      >
                        {row ? row.student.name : ''}
                      </td>
                      <td
                        className={`${density.rowPad} ${density.cellText} px-0.5 text-center font-semibold text-slate-800`}
                        style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                      >
                        {row ? row.student.gender : ''}
                      </td>
                      {sheet.subjects.map((subj) => (
                        <td
                          key={subj.id}
                          className={`${density.rowPad} ${density.cellText} px-0.5 text-center tabular-nums text-slate-950`}
                          style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                        >
                          {row ? formatScore(row.student.scores[subj.id]) : ''}
                        </td>
                      ))}
                      <td
                        className={`${density.rowPad} ${density.cellText} px-0.5 text-center font-bold tabular-nums text-slate-950 ${
                          isBranded && !isTop3 ? 'bg-amber-50/35' : ''
                        }`}
                        style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                      >
                        {row && row.total !== null ? formatScore(row.total) : ''}
                      </td>
                      <td
                        className={`${density.rowPad} ${density.cellText} px-0.5 text-center font-bold tabular-nums ${
                          isBranded ? 'text-[#3A0B2E]' : 'text-slate-950'
                        } ${isBranded && !isTop3 ? 'bg-amber-50/35' : ''}`}
                        style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                      >
                        {row && row.average !== null ? formatAvg(row.average) : ''}
                      </td>
                      <td
                        className={`${density.rowPad} ${density.cellText} px-0.5 text-center font-bold tabular-nums ${
                          isBranded && !isTop3 ? 'bg-amber-50/35' : ''
                        }`}
                        style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                      >
                        {row && row.rank !== null ? (
                          medalCls ? (
                            <span
                              className={`inline-flex items-center justify-center w-[22px] h-[22px] rounded-full text-[11.5px] font-bold ${medalCls}`}
                            >
                              {row.rank}
                            </span>
                          ) : (
                            row.rank
                          )
                        ) : (
                          ''
                        )}
                      </td>
                      <td
                        className={`${density.rowPad} ${density.cellText} px-0.5 text-center font-bold ${
                          isBranded && !isTop3 ? 'bg-amber-50/35' : ''
                        }`}
                        style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                      >
                        {row && row.average !== null ? (
                          <span style={isBranded ? { color: row.gradeColorHex } : undefined}>
                            {row.grade}
                          </span>
                        ) : (
                          ''
                        )}
                      </td>
                      {showRemarksCol && (
                        <td
                          className={`${density.rowPad} px-1 text-left text-[10px] truncate text-slate-700`}
                        >
                          {row ? row.student.remarks : ''}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Official Summary Footer Line */}
            <div
              className={`${isCompactMode ? 'mt-2 py-1.5 text-[11px]' : 'mt-3 py-2 text-[12px]'} px-2.5 rounded-md bg-slate-50/90 border border-slate-300 text-slate-950 flex flex-wrap items-center justify-between gap-2`}
            >
              <div>
                បញ្ឈប់បញ្ជីត្រឹមលេខរៀងទី{' '}
                <span className="font-official-bold tabular-nums">{summary.totalStudents}</span> នាក់
                <span className="mx-2 text-slate-400">•</span>
                សិស្សជាប់មធ្យមភាគ (≥{sheet.passThreshold})៖{' '}
                <span className="font-official-bold tabular-nums">{summary.passedCount}</span> នាក់
                <span className="mx-2 text-slate-400">•</span>
                សិស្សធ្លាក់មធ្យមភាគ (&lt;{sheet.passThreshold})៖{' '}
                <span className="font-official-bold tabular-nums">{summary.failedCount}</span> នាក់
                {summary.unscoredStudentsCount > 0 && (
                  <>
                    <span className="mx-2 text-slate-400">•</span>
                    <span className="text-slate-700">
                      មិនទាន់មានពិន្ទុ៖{' '}
                      <span className="font-official-bold tabular-nums">
                        {summary.unscoredStudentsCount}
                      </span>{' '}
                      នាក់
                    </span>
                  </>
                )}
              </div>
              {summary.classAverage !== null && (
                <div>
                  មធ្យមភាគរួម៖{' '}
                  <span className="font-official-bold tabular-nums">
                    {formatAvg(summary.classAverage)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM SECTION: Authentic Cambodian Administrative Signature Block anchored cleanly at bottom */}
          <div className={`${density.sigMargin} pb-1 grid grid-cols-2 gap-8 ${isCompactMode ? 'text-[11px]' : 'text-[12px]'} text-slate-950`}>
            {/* Left: Principal Approval */}
            <div className={`text-center ${isCompactMode ? 'pt-4' : 'pt-6'}`}>
              <div>បានឃើញ និងឯកភាព</div>
              <div className={`font-moul ${isCompactMode ? 'text-[11.5px]' : 'text-[12.5px]'} mt-0.5`}>
                {cfg.principalTitle || 'នាយកសាលា'}
              </div>
              <div className={density.sigSpace} />
              {cfg.principalName && (
                <div className="font-official-bold text-[12px]">{cfg.principalName}</div>
              )}
            </div>

            {/* Right: Lunar Date + Location/Solar Date + Homeroom Teacher */}
            <div className="text-center">
              <div>{cfg.lunarDateText}</div>
              <div className="mt-0.5">
                {cfg.locationPrefix} ខែ {cfg.signatureMonth} ឆ្នាំ {cfg.signatureYear}
              </div>
              <div className={`font-moul ${isCompactMode ? 'text-[11.5px]' : 'text-[12.5px]'} mt-0.5`}>
                {cfg.teacherTitle || 'គ្រូបន្ទុកថ្នាក់'}
              </div>
              <div className={density.sigSpace} />
              {cfg.teacherName && (
                <div className="font-official-bold text-[12px]">{cfg.teacherName}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PrintSheetView: React.FC<PrintSheetViewProps> = ({
  activeSheet,
  allSheets,
  onUpdatePrintConfig,
  onExportExcel,
}) => {
  const [printScope, setPrintScope] = useState<'active' | 'all'>('active');
  const cfg = activeSheet.printConfig;
  const orientation = cfg.orientation || 'portrait';
  const headerLayout = cfg.headerLayout ?? 'moeys-standard';
  const showWallBorder = cfg.showWallBorder ?? true;
  const showRemarksCol = cfg.showRemarksCol ?? true;
  const academicYear = cfg.academicYear || '២០២៥-២០២៦';
  const sheetsToRender = printScope === 'all' ? allSheets : [activeSheet];

  return (
    <div className="print-wrapper space-y-4">
      {/* Dynamic @page orientation helper — margin: 0 lets our exact 210x295mm box control 8mm padding cleanly */}
      <style>{`@media print { @page { size: A4 ${orientation}; margin: 0; } }`}</style>

      {/* Print Controls Bar (Hidden when printing) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3.5 font-khmer">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={printScope}
              onChange={(e) => setPrintScope(e.target.value as 'active' | 'all')}
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#E5007E]"
            >
              <option value="active">បោះពុម្ពតែថ្នាក់នេះ ({activeSheet.tabName})</option>
              <option value="all">បោះពុម្ពគ្រប់ថ្នាក់ទាំងអស់ ({allSheets.length} ទំព័រ)</option>
            </select>

            <select
              value={headerLayout}
              onChange={(e) =>
                onUpdatePrintConfig({
                  headerLayout: e.target.value as PrintConfig['headerLayout'],
                })
              }
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-pink-300 bg-pink-50/50 text-[#3A0B2E]"
            >
              <option value="moeys-standard">ទម្រង់ស្តង់ដាររដ្ឋបាលកម្ពុជា (Khmer OS Muol Light ★)</option>
              <option value="centered-tis">ទម្រង់ក្បាលសាលាកណ្ដាល (TIS Centered)</option>
            </select>

            <select
              value={orientation}
              onChange={(e) =>
                onUpdatePrintConfig({ orientation: e.target.value as PrintConfig['orientation'] })
              }
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
            >
              <option value="portrait">A4 បញ្ឈរ (Portrait — បិទក្នុងថ្នាក់)</option>
              <option value="landscape">A4 ផ្ដេក (Landscape)</option>
            </select>

            <select
              value={cfg.colorMode}
              onChange={(e) =>
                onUpdatePrintConfig({ colorMode: e.target.value as PrintConfig['colorMode'] })
              }
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
            >
              <option value="branded">ពណ៌ផ្លូវការសាលា TIS</option>
              <option value="formal-bw">ស-ខ្មៅ ស្តង់ដារក្រសួង</option>
            </select>

            <select
              value={cfg.padToRows}
              onChange={(e) => onUpdatePrintConfig({ padToRows: Number(e.target.value) })}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
            >
              <option value={0}>ជួរសមល្មមតាមសិស្ស</option>
              <option value={15}>បន្ថែមដល់ 15 ជួរ</option>
              <option value={20}>បន្ថែមដល់ 20 ជួរ</option>
              <option value={25}>បន្ថែមដល់ 25 ជួរ</option>
              <option value={30}>បន្ថែមដល់ 30 ជួរ</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onExportExcel(
                  sheetsToRender,
                  printScope === 'all'
                    ? `TIS_All_Classes_${activeSheet.year}`
                    : `TIS_${activeSheet.gradeLevel}_${activeSheet.month}_${activeSheet.year}`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel ស្តង់ដារ (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5007E] hover:bg-[#c8006e] text-white text-xs font-bold cursor-pointer shadow-sm shadow-pink-500/20"
            >
              <Printer className="w-4 h-4" />
              បោះពុម្ព A4 បញ្ឈរ / PDF
            </button>
          </div>
        </div>

        {/* Toggle & Official Metadata customization row */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-slate-700 pb-1">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showKingdomHeader}
                onChange={(e) => onUpdatePrintConfig({ showKingdomHeader: e.target.checked })}
                className="accent-[#E5007E]"
              />
              ព្រះរាជាណាចក្រកម្ពុជា
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showWallBorder}
                onChange={(e) => onUpdatePrintConfig({ showWallBorder: e.target.checked })}
                className="accent-[#E5007E]"
              />
              ស៊ុមបិទក្នុងថ្នាក់
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.showLogo}
                onChange={(e) => onUpdatePrintConfig({ showLogo: e.target.checked })}
                className="accent-[#E5007E]"
              />
              Logo សាលា
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.highlightTop3}
                onChange={(e) => onUpdatePrintConfig({ highlightTop3: e.target.checked })}
                className="accent-[#E5007E]"
              />
              មេដាយ Top 3
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showRemarksCol}
                onChange={(e) => onUpdatePrintConfig({ showRemarksCol: e.target.checked })}
                className="accent-[#E5007E]"
              />
              ជួរ «ផ្សេងៗ»
            </label>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              ឆ្នាំសិក្សា
            </label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => onUpdatePrintConfig({ academicYear: e.target.value })}
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              កាលបរិច្ឆេទចន្ទគតិ
            </label>
            <input
              type="text"
              value={cfg.lunarDateText}
              onChange={(e) => onUpdatePrintConfig({ lunarDateText: e.target.value })}
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              ខែហត្ថលេខា
            </label>
            <select
              value={cfg.signatureMonth}
              onChange={(e) => onUpdatePrintConfig({ signatureMonth: e.target.value })}
              className="w-full px-1.5 py-1 text-xs rounded-lg border border-slate-200 bg-white"
            >
              {KHMER_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              គ្រូបន្ទុកថ្នាក់
            </label>
            <input
              type="text"
              value={cfg.teacherName}
              placeholder="(ឈ្មោះគ្រូ ឬ ទទេ)"
              onChange={(e) => onUpdatePrintConfig({ teacherName: e.target.value })}
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>
        </div>

        {/* Extra editable line: Location & Principal Name + Print tip */}
        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-4">
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              ទីតាំង និងថ្ងៃទី (មុនខែហត្ថលេខា)
            </label>
            <input
              type="text"
              value={cfg.locationPrefix}
              onChange={(e) => onUpdatePrintConfig({ locationPrefix: e.target.value })}
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              ឈ្មោះនាយកសាលា (ជាជម្រើស)
            </label>
            <input
              type="text"
              value={cfg.principalName}
              placeholder="(ទទេសម្រាប់ចុះហត្ថលេខា)"
              onChange={(e) => onUpdatePrintConfig({ principalName: e.target.value })}
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>
          <div className="md:col-span-5 text-[11px] text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/80">
            💡 ពេលព្រីន៖ ប្រព័ន្ធកំណត់ក្រដាស <strong className="text-slate-700">១ សន្លឹក A4 ស្អាត</strong> ស្វ័យប្រវត្តិ • ធីក{' '}
            <strong className="text-[#E5007E]">Background graphics</strong> បើចង់ព្រីនពណ៌ផ្ទៃក្បាលតារាង។
          </div>
        </div>
      </div>

      {/* Rendered A4 Sheet Preview(s) — scrollable container on narrow viewports */}
      <div className="print-container overflow-x-auto space-y-6 pb-8">
        {sheetsToRender.map((s) => (
          <SingleOfficialPage key={s.id} sheet={s} />
        ))}
      </div>
    </div>
  );
};
