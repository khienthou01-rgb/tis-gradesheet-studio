import React, { useState } from 'react';
import { Award, CheckCircle2, Printer, Users } from 'lucide-react';
import type { ComputedStudentResult, GradeSheet, SheetSummary } from '../types/gradebook';
import { formatAvg, formatScore } from '../utils/calculations';

function toKhmerDigits(input: string): string {
  const map = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return input.replace(/[0-9]/g, (d) => map[Number(d)]);
}

interface ReportCardViewProps {
  sheet: GradeSheet;
  rows: ComputedStudentResult[];
  summary: SheetSummary;
  selectedStudentId: string | null;
  onSelectStudentId: (id: string) => void;
  onUpdateStudentRemark?: (studentId: string, remarks: string) => void;
}

const SingleReportCard: React.FC<{
  sheet: GradeSheet;
  result: ComputedStudentResult;
  summary: SheetSummary;
}> = ({ sheet, result, summary }) => {
  const st = result.student;
  const schoolParts = sheet.schoolName.split(' - ');
  const schoolNameKh = schoolParts[0]?.trim() || 'សាលាអន្តរជាតិ ធានស៊ីន';
  const schoolNameEn = schoolParts[1]?.trim() || 'Tian Xin International School';
  const academicYear = sheet.printConfig.academicYear || '២០២៥-២០២៦';

  return (
    <div className="report-card-page print-page mx-auto max-w-[794px] bg-white p-4 font-official">
      <div className="border-[2.5px] border-[#3A0B2E] p-[3.5px]">
        <div className="border-[1.2px] border-[#C98A1B] p-6 sm:p-7">
        {/* National Motto */}
        <div className="text-center mb-2.5">
          <div className="font-moul text-[15.5px] text-[#1E1B4B]">ព្រះរាជាណាចក្រកម្ពុជា</div>
          <div className="font-moul text-[14px] text-[#1E1B4B] -mt-0.5">
            ជាតិ សាសនា ព្រះមហាក្សត្រ
          </div>
          <div className="flex justify-center my-1" aria-hidden="true">
            <svg width="132" height="12" viewBox="0 0 118 12" fill="none">
              <path d="M4 6H44" stroke="#C98A1B" strokeWidth="1" strokeLinecap="round" />
              <path d="M74 6H114" stroke="#C98A1B" strokeWidth="1" strokeLinecap="round" />
              <path d="M59 1L63.5 6L59 11L54.5 6L59 1Z" fill="#C98A1B" />
            </svg>
          </div>
        </div>

        {/* School Header + Grade Badge */}
        <div className="flex items-center justify-between gap-4 pb-3.5 border-b-2 border-[#3A0B2E]">
          <div className="flex items-center gap-3.5">
            <img
              src="/tis-logo.png"
              alt="TIS Logo"
              className="w-[76px] h-[76px] object-contain shrink-0"
            />
            <div>
              <div className="font-moul text-[14.5px] text-[#3A0B2E]">{schoolNameKh}</div>
              <div
                className="text-[12.5px] font-bold text-slate-800"
                style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
              >
                {schoolNameEn}
              </div>
              <div className="text-[12px] text-slate-600 mt-0.5">
                ឆ្នាំសិក្សា {academicYear} • ថ្នាក់ {sheet.gradeLevel}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[11px] text-slate-600">និទ្ទេស / Grade</div>
            <div
              className="mt-0.5 inline-flex items-center justify-center w-14 h-14 rounded-xl text-3xl font-bold text-white shadow-xs"
              style={{
                backgroundColor: result.gradeColorHex,
                fontFamily: "'Times New Roman', Georgia, serif",
              }}
            >
              {result.grade}
            </div>
            <div className="text-[11.5px] font-official-bold text-slate-800 mt-0.5">
              {result.gradeLabelKh}
            </div>
          </div>
        </div>

        {/* Report Title */}
        <div className="text-center my-3.5">
          <h1 className="font-moul text-[16.5px] text-[#3A0B2E]">
            ប័ណ្ណលទ្ធផលសិក្សា{sheet.examType} {sheet.month} ឆ្នាំ {toKhmerDigits(sheet.year)}
          </h1>
          <div
            className="text-[12px] font-bold text-slate-600 tracking-wide"
            style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
          >
            MONTHLY ACADEMIC REPORT CARD
          </div>
        </div>

        {/* Student Info Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 rounded-lg p-3 border border-slate-300 text-xs">
          <div>
            <div className="text-[10px] text-slate-500">គោត្តនាម និង នាម / Student</div>
            <div
              className="font-bold text-sm text-slate-950 mt-0.5"
              style={{ fontFamily: "'Times New Roman', 'Khmer OS Siemreap', serif" }}
            >
              {st.name || '—'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">ភេទ / Gender • ល.រ</div>
            <div className="font-official-bold text-slate-900 mt-0.5">
              {st.gender === 'M' ? 'ប្រុស (M)' : st.gender === 'F' ? 'ស្រី (F)' : '—'} • #{st.studentNo}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">មធ្យមភាគ / Average</div>
            <div
              className="font-bold text-base text-[#3A0B2E] tabular-nums"
              style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
            >
              {formatAvg(result.average)}
              <span className="text-[10px] font-normal text-slate-500"> / 100</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">ចំណាត់ថ្នាក់ / Rank</div>
            <div
              className="font-bold text-base text-[#E5007E] tabular-nums"
              style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
            >
              {result.rank !== null ? `#${result.rank}` : '—'}
              <span className="text-[10px] font-normal text-slate-600 font-official">
                {' '}
                / {summary.scoredStudentsCount} នាក់
              </span>
            </div>
          </div>
        </div>

        {/* Subjects Breakdown */}
        <div className="mt-3.5">
          <table className="print-table text-[11.5px]">
            <thead>
              <tr className="bg-[#FCE7F3] text-[#3A0B2E]">
                <th className="w-10 py-1.5 px-2 text-center font-official-bold">ល.រ</th>
                <th className="py-1.5 px-3 text-left font-official-bold">មុខវិជ្ជា / Subject</th>
                <th className="w-20 py-1.5 px-2 text-center font-official-bold">ពិន្ទុពេញ</th>
                <th className="w-24 py-1.5 px-2 text-center font-official-bold">ពិន្ទុទទួលបាន</th>
                <th className="w-24 py-1.5 px-2 text-center font-official-bold">មធ្យមភាគថ្នាក់</th>
                <th className="w-32 py-1.5 px-3 text-left font-official-bold">កម្រិត</th>
              </tr>
            </thead>
            <tbody>
              {sheet.subjects.map((subj, idx) => {
                const score = st.scores[subj.id];
                const pct =
                  score !== null && score !== undefined && subj.maxScore > 0
                    ? Math.min(100, Math.max(0, (score / subj.maxScore) * 100))
                    : 0;
                const classSubjAvg = summary.subjectAverages[subj.id];

                return (
                  <tr key={subj.id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                    <td className="py-1.5 px-2 text-center tabular-nums">{idx + 1}</td>
                    <td
                      className="py-1.5 px-3 font-semibold text-slate-900"
                      style={{ fontFamily: "'Times New Roman', 'Khmer OS Siemreap', serif" }}
                    >
                      {subj.name}
                    </td>
                    <td
                      className="py-1.5 px-2 text-center tabular-nums text-slate-600"
                      style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                    >
                      {subj.maxScore}
                    </td>
                    <td
                      className="py-1.5 px-2 text-center font-bold tabular-nums text-slate-950"
                      style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                    >
                      {score !== null && score !== undefined ? formatScore(score) : '—'}
                    </td>
                    <td
                      className="py-1.5 px-2 text-center tabular-nums text-slate-600"
                      style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                    >
                      {formatAvg(classSubjAvg)}
                    </td>
                    <td className="py-1.5 px-3">
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              pct >= 80
                                ? '#059669'
                                : pct >= 60
                                  ? '#2563EB'
                                  : pct >= 50
                                    ? '#D97706'
                                    : '#DC2626',
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}

              {/* Total Row */}
              <tr className="bg-[#FFFBEB] font-bold text-[#3A0B2E]">
                <td colSpan={3} className="py-2 px-3 text-right font-official-bold">
                  ពិន្ទុសរុប / Total Score
                </td>
                <td
                  className="py-2 px-2 text-center tabular-nums text-sm font-bold"
                  style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                >
                  {result.total !== null ? formatScore(result.total) : '—'}
                </td>
                <td colSpan={2} className="py-2 px-3 text-xs">
                  {result.isPassed === true ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-official-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> ជាប់មធ្យមភាគ (Passed)
                    </span>
                  ) : result.isPassed === false ? (
                    <span className="text-red-600 font-official-bold">
                      ត្រូវខិតខំបន្ថែម (Needs Improvement)
                    </span>
                  ) : (
                    <span className="text-slate-400">មិនទាន់មានពិន្ទុ</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Attendance & Remarks */}
        {(sheet.showAttendanceCols ||
          (st.excusedAbsences ?? 0) > 0 ||
          (st.unexcusedAbsences ?? 0) > 0) && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-sky-50/60 border border-sky-200 flex items-center justify-between text-[11px] text-slate-800">
            <span className="font-official-bold text-sky-900">
              កំណត់ត្រាអវត្តមាន / Attendance៖
            </span>
            <span className="flex items-center gap-4 tabular-nums">
              <span>
                មានច្បាប់ (Excused)៖ <strong className="text-amber-700">{st.excusedAbsences ?? 0} ថ្ងៃ</strong>
              </span>
              <span>
                អត់ច្បាប់ (Unexcused)៖{' '}
                <strong className={(st.unexcusedAbsences ?? 0) > 0 ? 'text-red-600' : 'text-slate-800'}>
                  {st.unexcusedAbsences ?? 0} ថ្ងៃ
                </strong>
              </span>
            </span>
          </div>
        )}

        <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-300 text-[11.5px]">
          <span className="font-official-bold text-slate-900">
            មតិយោបល់របស់គ្រូ / Teacher's Remark៖{' '}
          </span>
          <span className="text-slate-800">
            {st.remarks ||
              (result.average !== null && result.average >= 90
                ? 'សិស្សមានលទ្ធផលល្អប្រសើរណាស់ សូមបន្តការខិតខំប្រឹងប្រែង!'
                : result.average !== null && result.average >= 80
                  ? 'សិស្សមានលទ្ធផលល្អណាស់ សូមបន្តការសិក្សាឲ្យកាន់តែប្រសើរឡើង!'
                  : result.average !== null && result.average >= 50
                    ? 'សិស្សខិតខំរៀនសូត្របានល្អ សូមបន្ថែមការអនុវត្តនៅផ្ទះ។'
                    : '...................................................................................................')}
          </span>
        </div>

        {/* Official 3-Column Signatures */}
        <div className="mt-6 grid grid-cols-3 gap-4 text-center text-[11px] text-slate-900">
          <div>
            <div className="font-moul text-[10.5px]">អាណាព្យាបាលសិស្ស</div>
            <div className="text-[10px] text-slate-500">Parent's Signature</div>
            <div className="h-12" />
            <div className="border-t border-dotted border-slate-500 mx-4 pt-1 text-[10px]">
              ថ្ងៃទី....... ខែ....... ឆ្នាំ {sheet.year}
            </div>
          </div>
          <div>
            <div className="font-moul text-[10.5px]">
              {sheet.printConfig.principalTitle || 'នាយកសាលា'}
            </div>
            <div className="text-[10px] text-slate-500">Principal</div>
            <div className="h-12" />
            <div className="border-t border-dotted border-slate-500 mx-4 pt-1 text-[10px]">
              {sheet.printConfig.principalName || 'ហត្ថលេខា និងត្រា'}
            </div>
          </div>
          <div>
            <div className="font-moul text-[10.5px]">
              {sheet.printConfig.teacherTitle || 'គ្រូបន្ទុកថ្នាក់'}
            </div>
            <div className="text-[10px] text-slate-500">Homeroom Teacher</div>
            <div className="h-12" />
            <div className="border-t border-dotted border-slate-500 mx-4 pt-1 text-[10px]">
              {sheet.printConfig.teacherName || 'ហត្ថលេខា'}
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

export const ReportCardView: React.FC<ReportCardViewProps> = ({
  sheet,
  rows,
  summary,
  selectedStudentId,
  onSelectStudentId,
  onUpdateStudentRemark,
}) => {
  const [printAll, setPrintAll] = useState(false);

  const activeResult =
    rows.find((r) => r.student.id === selectedStudentId) ?? rows[0] ?? null;

  const listToRender = printAll ? rows : activeResult ? [activeResult] : [];

  return (
    <div className="print-wrapper space-y-4">
      <style>{`@media print { @page { size: A4 portrait; margin: 0; } }`}</style>

      {/* Toolbar */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 font-khmer">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#E5007E]" />
            <span className="text-xs font-bold text-slate-700">ជ្រើសរើសសិស្ស៖</span>
          </div>

          <select
            disabled={printAll}
            value={activeResult?.student.id ?? ''}
            onChange={(e) => onSelectStudentId(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white disabled:opacity-50"
          >
            {rows.map((r) => (
              <option key={r.student.id} value={r.student.id}>
                #{r.student.studentNo} — {r.student.name || 'គ្មានឈ្មោះ'} (មធ្យមភាគ{' '}
                {formatAvg(r.average)})
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={printAll}
              onChange={(e) => setPrintAll(e.target.checked)}
              className="accent-[#E5007E]"
            />
            <Users className="w-3.5 h-3.5 text-[#E5007E]" />
            បង្ហាញ & បោះពុម្ពគ្រប់សិស្សទាំង {rows.length} នាក់
          </label>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5007E] hover:bg-[#c8006e] text-white text-xs font-bold cursor-pointer shadow-sm"
        >
          <Printer className="w-4 h-4" />
          បោះពុម្ពប័ណ្ណពិន្ទុ ({listToRender.length} សន្លឹក)
        </button>

        {/* Live editable teacher remark for the selected student */}
        {!printAll && activeResult && onUpdateStudentRemark && (
          <div className="w-full pt-3 border-t border-slate-100 flex items-center gap-2.5">
            <label className="text-xs font-bold text-slate-600 shrink-0">
              មតិគ្រូផ្ទាល់ខ្លួន ({activeResult.student.name})៖
            </label>
            <input
              type="text"
              value={activeResult.student.remarks}
              onChange={(e) => onUpdateStudentRemark(activeResult.student.id, e.target.value)}
              placeholder="សរសេរមតិយោបល់ផ្ទាល់ខ្លួនជូនអាណាព្យាបាល (បើទទេ ប្រព័ន្ធនឹងបំពេញមតិលំនាំដើមស្វ័យប្រវត្តិ)..."
              className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>
        )}
      </div>

      {/* Cards */}
      <div className="print-container space-y-6 pb-8">
        {listToRender.map((r) => (
          <SingleReportCard
            key={r.student.id}
            sheet={sheet}
            result={r}
            summary={summary}
          />
        ))}
      </div>
    </div>
  );
};
