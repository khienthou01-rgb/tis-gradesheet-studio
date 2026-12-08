import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Download,
  Lock,
  Printer,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type { ExamType, GradeSheet, TermCode, TermFormulaMode } from '../types/gradebook';
import {
  computeTermSummary,
  formatAvg,
  getBaseClassName,
  getClassKey,
  getNextKhmerMonth,
  getSheetPeriodLabel,
  getSheetTerm,
  TERM_LIST,
  TERM_META,
} from '../utils/calculations';

interface TermSummaryViewProps {
  activeSheet: GradeSheet;
  allSheets: GradeSheet[];
  onSelectSheet: (id: string) => void;
  onCreatePeriodForClass: (
    baseSheetId: string,
    month: string,
    examType: ExamType,
    keepRosterOnly: boolean,
    targetTerm?: TermCode
  ) => void;
}

const DEFAULT_TERM_MONTH: Record<TermCode, string> = {
  'Term 1': 'តុលា',
  'Term 2': 'មករា',
  'Term 3': 'មេសា',
  'Term 4': 'កក្កដា',
};

const FORMULA_OPTIONS: Array<{
  id: TermFormulaMode;
  labelKh: string;
  formulaDesc: string;
}> = [
  {
    id: 'equal-months',
    labelKh: 'មធ្យមភាគស្មើគ្នាគ្រប់ខែក្នុង Term',
    formulaDesc: 'រូបមន្ត៖ (ផលបូកមធ្យមភាគគ្រប់ខែ) ÷ ចំនួនខែមានពិន្ទុ',
  },
  {
    id: 'cambodia-50-50',
    labelKh: '៥០% ប្រចាំខែ + ៥០% ប្រឡងបញ្ចប់ Term / ឆមាស',
    formulaDesc: 'រូបមន្ត៖ (មធ្យមភាគប្រចាំខែ × 0.5) + (ពិន្ទុប្រឡងបញ្ចប់ Term/ឆមាស × 0.5)',
  },
  {
    id: 'intl-60-40',
    labelKh: '៦០% ប្រចាំខែ + ៤០% ប្រឡងបញ្ចប់ Term / ឆមាស (អន្តរជាតិ)',
    formulaDesc: 'រូបមន្ត៖ (មធ្យមភាគប្រចាំខែ × 0.6) + (ពិន្ទុប្រឡងបញ្ចប់ Term/ឆមាស × 0.4)',
  },
  {
    id: 'annual-terms',
    labelKh: 'ប្រចាំឆ្នាំតាម Term (មធ្យមភាគ Term 1 – Term 4)',
    formulaDesc: 'រូបមន្ត៖ (Term 1 + Term 2 + Term 3 + Term 4) ÷ ចំនួន Term មានពិន្ទុ',
  },
  {
    id: 'annual-sem1-sem2',
    labelKh: 'ប្រចាំឆ្នាំ (៥០% ឆមាសទី ១ + ៥០% ឆមាសទី ២)',
    formulaDesc: 'រូបមន្ត៖ (លទ្ធផលឆមាសទី ១ + លទ្ធផលឆមាសទី ២) ÷ 2',
  },
];

export const TermSummaryView: React.FC<TermSummaryViewProps> = ({
  activeSheet,
  allSheets,
  onSelectSheet,
  onCreatePeriodForClass,
}) => {
  const [selectedTerm, setSelectedTerm] = useState<'ALL' | TermCode>('ALL');
  const [formulaMode, setFormulaMode] = useState<TermFormulaMode>('cambodia-50-50');
  const [reportTitle, setReportTitle] = useState('តារាងបូកសរុបលទ្ធផលសិក្សាប្រចាំ Term');

  const classKey = getClassKey(activeSheet);
  const className = getBaseClassName(activeSheet);

  const classSheets = useMemo(
    () => allSheets.filter((s) => getClassKey(s) === classKey),
    [allSheets, classKey]
  );

  const scopedSheets = useMemo(() => {
    if (selectedTerm === 'ALL') return classSheets;
    return classSheets.filter((s) => getSheetTerm(s) === selectedTerm);
  }, [classSheets, selectedTerm]);

  const { orderedSheets, monthlySheets, semesterSheets, rows } = useMemo(
    () => computeTermSummary(scopedSheets, formulaMode, activeSheet.gradeScale),
    [scopedSheets, formulaMode, activeSheet.gradeScale]
  );

  const showTermComparisonCols = selectedTerm === 'ALL' && formulaMode === 'annual-terms';

  const handleSelectTermTab = (nextTerm: 'ALL' | TermCode) => {
    setSelectedTerm(nextTerm);
    if (nextTerm === 'ALL') {
      setReportTitle('តារាងបូកសរុបលទ្ធផលសិក្សាប្រចាំឆ្នាំ (គ្រប់ Term)');
    } else {
      setReportTitle(`តារាងបូកសរុបលទ្ធផលសិក្សាប្រចាំ ${nextTerm}`);
      if (formulaMode === 'annual-terms') {
        setFormulaMode('cambodia-50-50');
      }
    }
  };

  const activeFormulaInfo =
    FORMULA_OPTIONS.find((f) => f.id === formulaMode) ?? FORMULA_OPTIONS[0];

  const scoredRows = rows.filter((r) => r.finalAverage !== null);
  const overallAvg =
    scoredRows.length > 0
      ? scoredRows.reduce((acc, r) => acc + (r.finalAverage ?? 0), 0) / scoredRows.length
      : null;
  const passedCount = scoredRows.filter(
    (r) => (r.finalAverage ?? 0) >= activeSheet.passThreshold
  ).length;
  const passRate = scoredRows.length > 0 ? Math.round((passedCount / scoredRows.length) * 100) : 0;

  const exportConsolidatedCsv = () => {
    const headers = [
      'ល.រ',
      'គោត្តនាម និង នាម',
      'ភេទ',
      ...orderedSheets.map((s) => getSheetPeriodLabel(s)),
      'មធ្យមភាគខែ',
      ...(semesterSheets.length > 0 ? ['ប្រឡងឆមាស'] : []),
      'មធ្យមភាគរួម',
      'ចំណាត់ថ្នាក់',
      'និទ្ទេស',
      'អវត្តមាន(ច្បាប់)',
      'អវត្តមាន(អត់ច្បាប់)',
    ];
    const escapeCell = (v: string | number) => {
      const s = String(v);
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const lines = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) =>
        [
          r.studentNo,
          r.name,
          r.gender,
          ...orderedSheets.map((s) => formatAvg(r.sheetAverages[s.id])),
          formatAvg(r.monthlyAverage),
          ...(semesterSheets.length > 0 ? [formatAvg(r.semesterExamAverage)] : []),
          formatAvg(r.finalAverage),
          r.rank ?? '',
          r.grade,
          r.totalExcused,
          r.totalUnexcused,
        ]
          .map(escapeCell)
          .join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TIS_TermSummary_${className}_${activeSheet.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="print-wrapper space-y-4">
      <style>{`@media print { @page { size: A4 landscape; margin: 0; } }`}</style>

      {/* Top Controls (Hidden on Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 font-khmer">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#3A0B2E] flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#E5007E]" />
              ប្រព័ន្ធបូកសរុបពិន្ទុតាម Term / ខែ / ប្រចាំឆ្នាំ — ថ្នាក់ {className}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{activeFormulaInfo.formulaDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportConsolidatedCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              ទាញយក CSV សរុប
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#E5007E] hover:bg-[#c8006e] text-white text-xs font-bold shadow-sm shadow-pink-500/20 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              បោះពុម្ពតារាងបូកសរុប A4
            </button>
          </div>
        </div>

        {/* Term 1 – Term 4 Scope Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-500 mr-1">បែងចែកតាម Term៖</span>
          <button
            type="button"
            onClick={() => handleSelectTermTab('ALL')}
            className={`px-3 py-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
              selectedTerm === 'ALL'
                ? 'bg-[#3A0B2E] text-white border-[#3A0B2E] shadow-2xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            គ្រប់ Term ({classSheets.length})
          </button>
          {TERM_LIST.map((t) => {
            const count = classSheets.filter((s) => getSheetTerm(s) === t).length;
            const active = selectedTerm === t;
            const meta = TERM_META[t];
            return (
              <button
                key={t}
                type="button"
                onClick={() => handleSelectTermTab(t)}
                className={`px-3 py-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  active
                    ? meta.activeClass
                    : count > 0
                      ? `${meta.badgeClass} hover:opacity-90`
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                }`}
              >
                {t} ({count})
              </button>
            );
          })}
        </div>

        {/* Formula + Title + Included Periods */}
        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              រូបមន្តគណនាលទ្ធផលរួម (Standard School Formula)
            </label>
            <select
              value={formulaMode}
              onChange={(e) => setFormulaMode(e.target.value as TermFormulaMode)}
              className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#E5007E]"
            >
              {FORMULA_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.labelKh}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              ចំណងជើងតារាងពេលបោះពុម្ព
            </label>
            <input
              type="text"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>

          <div className="lg:col-span-3 flex flex-wrap gap-1.5 justify-end">
            <button
              type="button"
              onClick={() => {
                const targetTerm = selectedTerm === 'ALL' ? getSheetTerm(activeSheet) : selectedTerm;
                const nextMonth =
                  selectedTerm !== 'ALL' && scopedSheets.length === 0
                    ? DEFAULT_TERM_MONTH[selectedTerm]
                    : getNextKhmerMonth(activeSheet.month);
                onCreatePeriodForClass(activeSheet.id, nextMonth, 'ប្រចាំខែ', true, targetTerm);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-[#3A0B2E] border border-pink-200 text-xs font-bold cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-[#E5007E]" />
              + ខែថ្មី{selectedTerm !== 'ALL' ? ` (${selectedTerm})` : ''}
            </button>
            <button
              type="button"
              onClick={() => {
                const targetTerm = selectedTerm === 'ALL' ? getSheetTerm(activeSheet) : selectedTerm;
                const examMonth =
                  selectedTerm !== 'ALL' && scopedSheets.length === 0
                    ? DEFAULT_TERM_MONTH[selectedTerm]
                    : activeSheet.month;
                onCreatePeriodForClass(
                  activeSheet.id,
                  examMonth,
                  'ប្រឡងបញ្ចប់ Term',
                  true,
                  targetTerm
                );
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold cursor-pointer"
            >
              + ប្រឡង Term
            </button>
          </div>
        </div>

        {/* Included Period Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">
            តារាងដែលបានបូកបញ្ចូល ({orderedSheets.length})៖
          </span>
          {orderedSheets.map((sh) => {
            const tCode = getSheetTerm(sh);
            return (
              <button
                key={sh.id}
                type="button"
                onClick={() => onSelectSheet(sh.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                  sh.id === activeSheet.id
                    ? 'bg-[#3A0B2E] text-white border-[#3A0B2E]'
                    : sh.examType === 'ប្រចាំខែ'
                      ? 'bg-slate-50 text-slate-700 border-slate-200 hover:border-pink-300'
                      : 'bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-400'
                }`}
                title="ចុចដើម្បីបើកកែតារាងខែនេះ"
              >
                {sh.isLocked && <Lock className="w-2.5 h-2.5" />}
                <span className="text-[9.5px] opacity-80">{TERM_META[tCode].short}</span>
                {getSheetPeriodLabel(sh)}
              </button>
            );
          })}
          {orderedSheets.length === 0 && selectedTerm !== 'ALL' && (
            <button
              type="button"
              onClick={() =>
                onCreatePeriodForClass(
                  activeSheet.id,
                  DEFAULT_TERM_MONTH[selectedTerm],
                  'ប្រចាំខែ',
                  true,
                  selectedTerm
                )
              }
              className="text-[11px] font-bold text-[#E5007E] bg-pink-50 hover:bg-pink-100 border border-pink-200 rounded-lg px-3 py-1 cursor-pointer"
            >
              + បង្កើតតារាងខែដំបូងសម្រាប់ {selectedTerm} (ខែ {DEFAULT_TERM_MONTH[selectedTerm]})
            </button>
          )}
          {orderedSheets.length === 1 && (
            <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-0.5 ml-1">
              💡 ថ្នាក់នេះទើបមាន ១ ខែ — ចុច <strong>«+ បន្ថែមខែថ្មី»</strong> ឬ{' '}
              <strong>«+ ប្រឡងឆមាស»</strong> ដើម្បីឱ្យប្រព័ន្ធគណនាបូកសរុបឆមាស និងប្រៀបធៀបវឌ្ឍនភាពសិស្សស្វ័យប្រវត្តិ!
            </span>
          )}
        </div>
      </div>

      {/* Printable Official Consolidated Sheet */}
      <div className="print-container overflow-x-auto pb-8">
        <div className="print-page mx-auto w-[1100px] min-h-[760px] bg-white border border-slate-200 rounded-xl p-7 shadow-xs">
          {/* Official Header */}
          <div className="flex items-start justify-between gap-4 pb-3 border-b-2 border-[#3A0B2E]">
            <div className="flex items-center gap-3">
              <img
                src="/tis-logo.png"
                alt="TIS Logo"
                className="w-16 h-16 object-contain shrink-0"
              />
              <div>
                <div className="font-moul text-base text-[#3A0B2E]">សាលាអន្តរជាតិ ធានស៊ីន</div>
                <div className="text-[11px] font-bold tracking-wider uppercase text-amber-700">
                  Tian Xin International School • 天心国际学校
                </div>
                <div className="text-[11px] text-slate-600 font-official mt-0.5">
                  កម្មវិធី៖ {activeSheet.program} • ថ្នាក់៖ <strong>{className}</strong> • ឆ្នាំសិក្សា{' '}
                  {activeSheet.printConfig.academicYear || '២០២៥-២០២៦'}
                </div>
              </div>
            </div>

            <div className="text-center">
              <div className="font-moul text-sm text-slate-900">ព្រះរាជាណាចក្រកម្ពុជា</div>
              <div className="font-moul text-xs text-slate-800">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
            </div>

            <div className="text-right font-official text-xs text-slate-600 space-y-0.5">
              <div>
                សិស្សសរុប៖ <strong className="text-slate-900">{rows.length} នាក់</strong>
              </div>
              <div>
                មធ្យមភាគរួម៖{' '}
                <strong className="text-[#3A0B2E]">{formatAvg(overallAvg)}</strong>
              </div>
              <div>
                អត្រាជាប់៖ <strong className="text-emerald-700">{passRate}%</strong>
              </div>
            </div>
          </div>

          {/* Center Title */}
          <div className="text-center my-3.5">
            <h1 className="font-moul text-lg text-[#3A0B2E]">{reportTitle}</h1>
            <p className="font-official text-xs text-slate-600 mt-0.5">
              ថ្នាក់ {className} • បូកសរុបចំនួន {monthlySheets.length} ខែ
              {semesterSheets.length > 0 ? ` និង ${semesterSheets.length} ការប្រឡងឆមាស` : ''} •{' '}
              {activeFormulaInfo.labelKh}
            </p>
          </div>

          {/* Consolidated Table */}
          <table className="print-table w-full text-xs font-official">
            <thead>
              <tr className="bg-pink-50 text-[#3A0B2E]">
                <th className="py-2 px-2 w-10 text-center font-official-bold">ល.រ</th>
                <th className="py-2 px-3 text-left font-official-bold">គោត្តនាម និង នាម</th>
                <th className="py-2 px-2 w-11 text-center font-official-bold">ភេទ</th>
                {showTermComparisonCols
                  ? TERM_LIST.map((t) => (
                      <th key={t} className="py-2 px-2 text-center font-official-bold min-w-[82px]">
                        <div>{t}</div>
                        <div className="text-[10px] font-normal text-slate-500">
                          {TERM_META[t].short}
                        </div>
                      </th>
                    ))
                  : orderedSheets.map((sh) => (
                      <th
                        key={sh.id}
                        className="py-2 px-2 text-center font-official-bold min-w-[78px]"
                      >
                        <div>{sh.examType === 'ប្រចាំខែ' ? `ខែ ${sh.month}` : sh.examType}</div>
                        <div className="text-[10px] font-normal text-slate-500">
                          {getSheetTerm(sh)} • {sh.year}
                        </div>
                      </th>
                    ))}
                {!showTermComparisonCols && (
                  <th className="py-2 px-2 text-center font-official-bold bg-amber-50/70">
                    មធ្យមភាគខែ
                  </th>
                )}
                {!showTermComparisonCols && semesterSheets.length > 0 && (
                  <th className="py-2 px-2 text-center font-official-bold bg-amber-50">
                    ប្រឡង Term/ឆមាស
                  </th>
                )}
                <th className="py-2 px-2 text-center font-official-bold bg-pink-100/80 text-[#3A0B2E]">
                  លទ្ធផលរួម
                </th>
                <th className="py-2 px-2 w-16 text-center font-official-bold bg-pink-100/80">
                  ចំណាត់ថ្នាក់
                </th>
                <th className="py-2 px-2 w-14 text-center font-official-bold bg-pink-100/80">
                  និទ្ទេស
                </th>
                <th className="py-2 px-2 w-20 text-center font-official-bold no-print">
                  វឌ្ឍនភាព
                </th>
                <th className="py-2 px-2 w-20 text-center font-official-bold">
                  អវត្តមាន
                  <div className="text-[9px] font-normal text-slate-500">ច្បាប់ / អត់</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr
                  key={r.key}
                  className={
                    r.rank !== null && r.rank <= 3
                      ? 'bg-amber-50/40'
                      : idx % 2 === 1
                        ? 'bg-slate-50/50'
                        : 'bg-white'
                  }
                >
                  <td className="py-1.5 px-2 text-center tabular-nums">{r.studentNo}</td>
                  <td className="py-1.5 px-3 font-semibold text-slate-900">{r.name}</td>
                  <td className="py-1.5 px-2 text-center">{r.gender || '—'}</td>
                  {showTermComparisonCols
                    ? TERM_LIST.map((t) => {
                        const val = r.termAverages?.[t] ?? null;
                        return (
                          <td
                            key={t}
                            className={`py-1.5 px-2 text-center tabular-nums font-semibold ${
                              val !== null && val < activeSheet.passThreshold
                                ? 'text-red-600'
                                : 'text-slate-700'
                            }`}
                          >
                            {formatAvg(val)}
                          </td>
                        );
                      })
                    : orderedSheets.map((sh) => {
                        const val = r.sheetAverages[sh.id];
                        return (
                          <td
                            key={sh.id}
                            className={`py-1.5 px-2 text-center tabular-nums ${
                              val !== null && val !== undefined && val < activeSheet.passThreshold
                                ? 'text-red-600 font-semibold'
                                : 'text-slate-700'
                            }`}
                          >
                            {formatAvg(val)}
                          </td>
                        );
                      })}
                  {!showTermComparisonCols && (
                    <td className="py-1.5 px-2 text-center font-semibold tabular-nums bg-amber-50/30">
                      {formatAvg(r.monthlyAverage)}
                    </td>
                  )}
                  {!showTermComparisonCols && semesterSheets.length > 0 && (
                    <td className="py-1.5 px-2 text-center font-semibold tabular-nums bg-amber-50/50">
                      {formatAvg(r.semesterExamAverage)}
                    </td>
                  )}
                  <td className="py-1.5 px-2 text-center font-extrabold text-[#3A0B2E] tabular-nums bg-pink-50/50">
                    {formatAvg(r.finalAverage)}
                  </td>
                  <td className="py-1.5 px-2 text-center font-extrabold tabular-nums bg-pink-50/50">
                    {r.rank ?? '—'}
                  </td>
                  <td
                    className="py-1.5 px-2 text-center font-extrabold bg-pink-50/50"
                    style={{ color: r.gradeColorHex }}
                  >
                    {r.grade}
                  </td>
                  <td className="py-1.5 px-2 text-center tabular-nums no-print">
                    {r.trendDelta === null ? (
                      <span className="text-slate-300">—</span>
                    ) : r.trendDelta > 0 ? (
                      <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold">
                        <TrendingUp className="w-3 h-3" />+{r.trendDelta.toFixed(1)}
                      </span>
                    ) : r.trendDelta < 0 ? (
                      <span className="inline-flex items-center gap-0.5 text-red-600 font-bold">
                        <TrendingDown className="w-3 h-3" />
                        {r.trendDelta.toFixed(1)}
                      </span>
                    ) : (
                      <span className="text-slate-400">0.0</span>
                    )}
                  </td>
                  <td className="py-1.5 px-2 text-center tabular-nums text-slate-600">
                    {r.totalExcused > 0 || r.totalUnexcused > 0 ? (
                      <span>
                        <span className="text-amber-700">{r.totalExcused}</span> /{' '}
                        <span className={r.totalUnexcused > 0 ? 'text-red-600 font-bold' : ''}>
                          {r.totalUnexcused}
                        </span>
                      </span>
                    ) : (
                      '0 / 0'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Official Signature Footer */}
          <div className="grid grid-cols-2 gap-12 mt-8 pt-2 text-center font-official text-xs">
            <div>
              <div>បានឃើញ និងឯកភាព</div>
              <div className="font-moul text-sm text-[#3A0B2E] mt-0.5">
                {activeSheet.printConfig.principalTitle || 'នាយកសាលា'}
              </div>
              <div className="h-14" />
              <div className="font-official-bold text-slate-800">
                {activeSheet.printConfig.principalName || '................................................'}
              </div>
            </div>
            <div>
              <div>{activeSheet.printConfig.lunarDateText}</div>
              <div>
                {activeSheet.printConfig.locationPrefix} ខែ {activeSheet.printConfig.signatureMonth}{' '}
                ឆ្នាំ {activeSheet.printConfig.signatureYear}
              </div>
              <div className="font-moul text-sm text-[#3A0B2E] mt-0.5">
                {activeSheet.printConfig.teacherTitle || 'គ្រូបន្ទុកថ្នាក់'}
              </div>
              <div className="h-10" />
              <div className="font-official-bold text-slate-800">
                {activeSheet.printConfig.teacherName || '................................................'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
