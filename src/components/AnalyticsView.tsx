import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  GraduationCap,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import type { ComputedStudentResult, GradeSheet, SheetSummary } from '../types/gradebook';
import { computeSheetResults, formatAvg, round2 } from '../utils/calculations';

interface AnalyticsViewProps {
  activeSheet: GradeSheet;
  activeRows: ComputedStudentResult[];
  activeSummary: SheetSummary;
  allSheets: GradeSheet[];
  onSelectSheet: (id: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  activeSheet,
  activeRows,
  activeSummary,
  allSheets,
  onSelectSheet,
}) => {
  const [scope, setScope] = useState<'class' | 'school'>('class');

  const schoolMetrics = useMemo(() => {
    const perClass = allSheets.map((s) => {
      const res = computeSheetResults(s);
      return { sheet: s, ...res };
    });

    let totalStudents = 0;
    let maleCount = 0;
    let femaleCount = 0;
    let scoredCount = 0;
    let passedCount = 0;
    let failedCount = 0;
    let sumAvg = 0;
    const gradeCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };

    perClass.forEach(({ rows, summary }) => {
      totalStudents += summary.totalStudents;
      maleCount += summary.maleCount;
      femaleCount += summary.femaleCount;
      scoredCount += summary.scoredStudentsCount;
      passedCount += summary.passedCount;
      failedCount += summary.failedCount;
      rows.forEach((r) => {
        if (r.average !== null) {
          sumAvg += r.average;
          gradeCounts[r.grade] = (gradeCounts[r.grade] ?? 0) + 1;
        }
      });
    });

    return {
      perClass,
      totalStudents,
      maleCount,
      femaleCount,
      scoredCount,
      passedCount,
      failedCount,
      passRate: scoredCount > 0 ? round2((passedCount / scoredCount) * 100) : 0,
      overallAvg: scoredCount > 0 ? round2(sumAvg / scoredCount) : null,
      gradeCounts,
    };
  }, [allSheets]);

  const topPerformers = useMemo(
    () =>
      [...activeRows]
        .filter((r) => r.average !== null)
        .sort((a, b) => (b.average ?? 0) - (a.average ?? 0))
        .slice(0, 5),
    [activeRows]
  );

  const needsAttention = useMemo(
    () =>
      activeRows.filter(
        (r) =>
          (r.average !== null && r.average < 70) ||
          (r.scoredSubjectCount > 0 && !r.isComplete)
      ),
    [activeRows]
  );

  return (
    <div className="space-y-5 font-khmer pb-8">
      {/* Scope Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#E5007E]" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">ផ្ទាំងវិភាគលទ្ធផលសិក្សា (Analytics)</h2>
            <p className="text-[11px] text-slate-500">
              {scope === 'class'
                ? `កំពុងវិភាគថ្នាក់៖ ${activeSheet.tabName}`
                : `កំពុងវិភាគទូទាំង ${allSheets.length} ថ្នាក់សរុប`}
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setScope('class')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              scope === 'class'
                ? 'bg-white text-[#3A0B2E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ថ្នាក់បច្ចុប្បន្ន
          </button>
          <button
            type="button"
            onClick={() => setScope('school')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              scope === 'school'
                ? 'bg-white text-[#3A0B2E] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            គ្រប់ថ្នាក់ទាំងអស់ ({allSheets.length})
          </button>
        </div>
      </div>

      {scope === 'class' ? (
        <>
          {/* Class KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>សិស្សសរុប</span>
                <Users className="w-4 h-4 text-[#E5007E]" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {activeSummary.totalStudents} នាក់
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                ប្រុស {activeSummary.maleCount} • ស្រី {activeSummary.femaleCount}
                {activeSummary.unscoredStudentsCount > 0 &&
                  ` • ទទេ ${activeSummary.unscoredStudentsCount}`}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>មធ្យមភាគថ្នាក់</span>
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-extrabold text-[#3A0B2E] mt-1 tabular-nums">
                {formatAvg(activeSummary.classAverage)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                ខ្ពស់បំផុត {formatAvg(activeSummary.highestAverage)} • ទាបបំផុត{' '}
                {formatAvg(activeSummary.lowestAverage)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>អត្រាជាប់មធ្យមភាគ</span>
                <GraduationCap className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
                {activeSummary.passRate}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                ជាប់ {activeSummary.passedCount} • ធ្លាក់ {activeSummary.failedCount} (≥
                {activeSheet.passThreshold})
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>និទ្ទេស A និង B</span>
                <Award className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
                {(activeSummary.gradeCounts.A ?? 0) + (activeSummary.gradeCounts.B ?? 0)} នាក់
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                និទ្ទេស A: {activeSummary.gradeCounts.A ?? 0} • និទ្ទេស B:{' '}
                {activeSummary.gradeCounts.B ?? 0}
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Grade Distribution */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Award className="w-4 h-4 text-[#E5007E]" />
                បំណែងចែកនិទ្ទេស (Grade Distribution)
              </h3>
              <div className="space-y-3">
                {activeSheet.gradeScale.map((rule) => {
                  const count = activeSummary.gradeCounts[rule.grade] ?? 0;
                  const pct =
                    activeSummary.scoredStudentsCount > 0
                      ? Math.round((count / activeSummary.scoredStudentsCount) * 100)
                      : 0;
                  return (
                    <div key={rule.grade} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          និទ្ទេស {rule.grade}{' '}
                          <span className="font-normal text-slate-500">
                            ({rule.labelKh} • ≥{rule.minAverage})
                          </span>
                        </span>
                        <span className="font-bold tabular-nums text-slate-700">
                          {count} នាក់ ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: rule.colorHex }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Subject Averages */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 mb-4 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                មធ្យមភាគតាមមុខវិជ្ជា (Subject Performance)
              </h3>
              <div className="space-y-3">
                {activeSheet.subjects.map((subj) => {
                  const avg = activeSummary.subjectAverages[subj.id];
                  const pct = avg !== null && subj.maxScore > 0 ? Math.min(100, (avg / subj.maxScore) * 100) : 0;
                  return (
                    <div key={subj.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{subj.name}</span>
                        <span className="font-bold tabular-nums text-[#3A0B2E]">
                          {formatAvg(avg)} / {subj.maxScore}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#E5007E] to-[#F5C04A] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Honor Roll & Needs Attention */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                តារាងកិត្តិយស Top 5 (Honor Roll)
              </h3>
              <div className="divide-y divide-slate-100">
                {topPerformers.map((r) => (
                  <div key={r.student.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 font-extrabold flex items-center justify-center tabular-nums">
                        {r.rank}
                      </span>
                      <div>
                        <div className="font-bold text-slate-900">{r.student.name}</div>
                        <div className="text-[10px] text-slate-500">
                          ពិន្ទុសរុប {r.total} • {r.gradeLabelKh}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-[#3A0B2E] tabular-nums">
                        {formatAvg(r.average)}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-extrabold text-white"
                        style={{ backgroundColor: r.gradeColorHex }}
                      >
                        {r.grade}
                      </span>
                    </div>
                  </div>
                ))}
                {topPerformers.length === 0 && (
                  <div className="py-6 text-center text-xs text-slate-400">មិនទាន់មានពិន្ទុ</div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                សិស្សគួរយកចិត្តទុកដាក់ / បាត់ពិន្ទុ ({needsAttention.length})
              </h3>
              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                {needsAttention.map((r) => (
                  <div key={r.student.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{r.student.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {!r.isComplete
                          ? `ទើបមានពិន្ទុ ${r.scoredSubjectCount}/${r.totalSubjectCount} មុខវិជ្ជា`
                          : `មធ្យមភាគក្រោម 70 (${r.gradeLabelKh})`}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold tabular-nums text-amber-700">
                        {formatAvg(r.average)}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-bold text-white"
                        style={{ backgroundColor: r.gradeColorHex }}
                      >
                        {r.grade}
                      </span>
                    </div>
                  </div>
                ))}
                {needsAttention.length === 0 && (
                  <div className="py-8 text-center text-xs text-emerald-600 font-semibold">
                    ល្អណាស់! សិស្សទាំងអស់មានពិន្ទុគ្រប់គ្រាន់ និងមធ្យមភាគ ≥ 70
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        /* School-wide Cross-Class Overview */
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-xs text-slate-500">សិស្សសរុបគ្រប់ថ្នាក់</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {schoolMetrics.totalStudents} នាក់
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                ប្រុស {schoolMetrics.maleCount} • ស្រី {schoolMetrics.femaleCount}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-xs text-slate-500">មធ្យមភាគរួមសាលា</div>
              <div className="text-2xl font-extrabold text-[#3A0B2E] mt-1 tabular-nums">
                {formatAvg(schoolMetrics.overallAvg)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                គិតលើសិស្សមានពិន្ទុ {schoolMetrics.scoredCount} នាក់
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-xs text-slate-500">អត្រាជាប់សរុប</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
                {schoolMetrics.passRate}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                ជាប់ {schoolMetrics.passedCount} • ធ្លាក់ {schoolMetrics.failedCount}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="text-xs text-slate-500">ចំនួនតារាងថ្នាក់សរុប</div>
              <div className="text-2xl font-extrabold text-[#E5007E] mt-1 tabular-nums">
                {allSheets.length} ថ្នាក់
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                និទ្ទេស A: {schoolMetrics.gradeCounts.A} • B: {schoolMetrics.gradeCounts.B} • C:{' '}
                {schoolMetrics.gradeCounts.C}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-xs text-slate-800">
              ប្រៀបធៀបលទ្ធផលតាមថ្នាក់នីមួយៗ
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 text-left">ថ្នាក់</th>
                    <th className="py-2.5 px-3 text-center">ខែ</th>
                    <th className="py-2.5 px-3 text-center">សិស្សសរុប</th>
                    <th className="py-2.5 px-3 text-center">ប្រុស / ស្រី</th>
                    <th className="py-2.5 px-3 text-center">មធ្យមភាគថ្នាក់</th>
                    <th className="py-2.5 px-3 text-center">ខ្ពស់បំផុត</th>
                    <th className="py-2.5 px-3 text-center">ជាប់ / ធ្លាក់</th>
                    <th className="py-2.5 px-3 text-center">សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schoolMetrics.perClass.map(({ sheet, summary }) => (
                    <tr key={sheet.id} className="hover:bg-pink-50/30">
                      <td className="py-2.5 px-4 font-bold text-slate-900">{sheet.tabName}</td>
                      <td className="py-2.5 px-3 text-center">{sheet.month} {sheet.year}</td>
                      <td className="py-2.5 px-3 text-center tabular-nums font-semibold">
                        {summary.totalStudents}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums text-slate-600">
                        {summary.maleCount} / {summary.femaleCount}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums font-extrabold text-[#3A0B2E]">
                        {formatAvg(summary.classAverage)}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums text-emerald-700 font-bold">
                        {formatAvg(summary.highestAverage)}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums">
                        <span className="text-emerald-600 font-bold">{summary.passedCount}</span>
                        {' / '}
                        <span className={summary.failedCount > 0 ? 'text-red-600 font-bold' : 'text-slate-400'}>
                          {summary.failedCount}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSheet(sheet.id);
                            setScope('class');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 text-[#E5007E] font-semibold cursor-pointer"
                        >
                          បើកមើល
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
