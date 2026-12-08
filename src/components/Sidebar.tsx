import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CopyPlus,
  Download,
  FileSpreadsheet,
  FolderUp,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { GradeSheet, TermCode } from '../types/gradebook';
import {
  auditSheet,
  computeSheetResults,
  getBaseClassName,
  getClassKey,
  getSheetPeriodLabel,
  getSheetTerm,
  sortClassSheetsChronologically,
  TERM_LIST,
  TERM_META,
} from '../utils/calculations';

interface SidebarProps {
  sheets: GradeSheet[];
  activeSheetId: string;
  onSelectSheet: (id: string) => void;
  onCreateSheet: () => void;
  onDuplicateNextMonth: (id: string) => void;
  onDeleteSheet: (id: string) => void;
  onOpenImport: () => void;
  onExportAllExcel: () => void;
  onBackupJson: () => void;
  onResetSampleData: () => void;
  onOpenInstallApp?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sheets,
  activeSheetId,
  onSelectSheet,
  onCreateSheet,
  onDuplicateNextMonth,
  onDeleteSheet,
  onOpenImport,
  onExportAllExcel,
  onBackupJson,
  onResetSampleData,
  onOpenInstallApp,
}) => {
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [termFilter, setTermFilter] = useState<'ALL' | TermCode>('ALL');

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    sheets.forEach((s) => {
      if (s.month) set.add(s.month);
    });
    return Array.from(set);
  }, [sheets]);

  const filtered = sheets.filter((s) => {
    if (termFilter !== 'ALL' && getSheetTerm(s) !== termFilter) return false;
    if (monthFilter !== 'ALL' && s.month !== monthFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.tabName.toLowerCase().includes(q) ||
      s.gradeLevel.toLowerCase().includes(q) ||
      s.month.toLowerCase().includes(q) ||
      s.examType.toLowerCase().includes(q) ||
      s.program.toLowerCase().includes(q) ||
      getSheetTerm(s).toLowerCase().includes(q)
    );
  });

  // Group filtered sheets cleanly by Class so multi-month workspaces stay super tidy!
  const groupedClasses = useMemo(() => {
    const map = new Map<string, { className: string; program: GradeSheet['program']; items: GradeSheet[] }>();
    filtered.forEach((sh) => {
      const k = getClassKey(sh);
      const existing = map.get(k);
      if (existing) {
        existing.items.push(sh);
      } else {
        map.set(k, {
          className: getBaseClassName(sh),
          program: sh.program,
          items: [sh],
        });
      }
    });
    return Array.from(map.values()).map((g) => ({
      ...g,
      items: sortClassSheetsChronologically(g.items),
    }));
  }, [filtered]);

  const programBadgeStyle = (program: GradeSheet['program']) => {
    switch (program) {
      case 'English':
        return 'bg-pink-50 text-[#E5007E] border-pink-200';
      case 'Chinese':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Khmer':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <aside className="no-print w-72 shrink-0 bg-white border-r border-slate-200/90 flex flex-col h-[100dvh] sticky top-0 select-none">
      {/* Brand Header */}
      <div className="px-4 pt-[calc(env(safe-area-inset-top,0px)+16px)] pb-4 border-b border-slate-100 bg-gradient-to-br from-[#3A0B2E] via-[#4D113D] to-[#6B1551] text-white">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-white p-0.5 shadow-md shrink-0 flex items-center justify-center">
            <img
              src="/tis-logo.png"
              alt="TIS Logo"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold tracking-tight truncate">TIS GradeSheet Studio</h1>
            <p className="text-[11px] text-pink-200 font-khmer truncate">
              ប្រព័ន្ធតារាងពិន្ទុ • រដ្ឋបាល និង IT
            </p>
          </div>
        </div>
      </div>

      {/* Create + Search */}
      <div className="p-3 space-y-2.5 border-b border-slate-100">
        <button
          onClick={onCreateSheet}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#E5007E] hover:bg-[#c8006e] active:scale-[0.99] text-white text-sm font-semibold shadow-sm shadow-pink-500/20 transition cursor-pointer font-khmer"
        >
          <Plus className="w-4 h-4" />
          បង្កើតតារាងថ្នាក់ថ្មី
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកថ្នាក់ ឬ ខែ..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-pink-500/25 focus:border-[#E5007E] font-khmer"
          />
        </div>

        {/* Term Filter Pills (Term 1 – Term 4) */}
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => setTermFilter('ALL')}
            className={`px-1.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer font-khmer ${
              termFilter === 'ALL'
                ? 'bg-[#3A0B2E] text-white border-[#3A0B2E]'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            ទាំងអស់
          </button>
          {TERM_LIST.map((t) => {
            const meta = TERM_META[t];
            const isSel = termFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTermFilter(t)}
                className={`px-1.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                  isSel ? meta.activeClass : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
                title={meta.labelKh}
              >
                {meta.short}
              </button>
            );
          })}
        </div>

        {/* Month Filter Dropdown */}
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#E5007E] shrink-0" />
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="w-full px-2 py-1 text-[11px] font-semibold rounded-lg bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-[#E5007E] font-khmer"
          >
            <option value="ALL">បង្ហាញគ្រប់ខែទាំងអស់ ({sheets.length} តារាង)</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                ច្រោះតែខែ {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Class List (Grouped by Class across Months) */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-2">
        <div className="px-2 py-0.5 flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-khmer">
          <span>បញ្ជីថ្នាក់ ({groupedClasses.length} ថ្នាក់)</span>
          <span>សិស្ស</span>
        </div>

        {groupedClasses.map((group) => (
          <div key={`${group.className}-${group.program}`} className="space-y-1">
            {group.items.length > 1 && (
              <div className="px-2 pt-1 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wide font-khmer">
                <span>
                  {group.className} ({group.items.length} ខែ/វគ្គ)
                </span>
                <span className="text-[9px]">{group.program}</span>
              </div>
            )}

            {group.items.map((sheet) => {
              const isActive = sheet.id === activeSheetId;
              const { rows } = computeSheetResults(sheet);
              const issues = auditSheet(sheet, rows);
              const errCount = issues.filter((i) => i.severity === 'error').length;
              const warnCount = issues.filter((i) => i.severity === 'warning').length;

              return (
                <div
                  key={sheet.id}
                  onClick={() => onSelectSheet(sheet.id)}
                  className={`group relative rounded-xl px-3 py-2 cursor-pointer transition border ${
                    isActive
                      ? 'bg-pink-50/80 border-pink-200/90 shadow-xs'
                      : 'bg-transparent border-transparent hover:bg-slate-50 hover:border-slate-200/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            errCount > 0
                              ? 'bg-red-500'
                              : warnCount > 0
                                ? 'bg-amber-400'
                                : 'bg-emerald-500'
                          }`}
                          title={
                            errCount > 0
                              ? `${errCount} កំហុស`
                              : warnCount > 0
                                ? `${warnCount} ចំណុចគួរពិនិត្យ`
                                : 'ទិន្នន័យស្អាតល្អ'
                          }
                        />
                        <span
                          className={`text-xs font-bold truncate font-khmer ${
                            isActive ? 'text-[#3A0B2E]' : 'text-slate-800'
                          }`}
                        >
                          {sheet.tabName}
                        </span>
                        {sheet.isLocked && (
                          <span title="តារាងនេះបានចាក់សោ">
                            <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-1 flex-wrap">
                        <span
                          className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${
                            TERM_META[getSheetTerm(sheet)].badgeClass
                          }`}
                        >
                          {getSheetTerm(sheet)}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${programBadgeStyle(
                            sheet.program
                          )}`}
                        >
                          {sheet.program}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-khmer">
                          {getSheetPeriodLabel(sheet)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-[#E5007E] text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {sheet.students.length}
                      </span>

                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateNextMonth(sheet.id);
                          }}
                          title="បង្កើតតារាងខែបន្ទាប់ (រក្សាឈ្មោះសិស្ស សម្អាតពិន្ទុ)"
                          className="p-1 rounded-md text-slate-500 hover:text-[#E5007E] hover:bg-white cursor-pointer"
                        >
                          <CopyPlus className="w-3.5 h-3.5" />
                        </button>
                        {sheets.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteSheet(sheet.id);
                            }}
                            title="លុបតារាងនេះ"
                            className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-white cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-8 text-xs text-slate-400 font-khmer">
            រកមិនឃើញថ្នាក់ដែលស្វែងរកទេ
          </div>
        )}
      </div>

      {/* Bottom IT / Admin Utility Actions */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/70 space-y-1.5">
        {onOpenInstallApp && (
          <button
            type="button"
            onClick={onOpenInstallApp}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-[#3A0B2E] to-[#6B1551] hover:opacity-95 text-white text-xs font-bold transition cursor-pointer shadow-xs font-khmer"
          >
            <Smartphone className="w-4 h-4 text-[#F5C04A]" />
            ដំឡើង App ទូរស័ព្ទ (ឥតគិតថ្លៃ)
          </button>
        )}

        <button
          type="button"
          onClick={onOpenImport}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white hover:bg-pink-50 border border-slate-200 hover:border-pink-200 text-slate-700 hover:text-[#3A0B2E] text-xs font-semibold transition cursor-pointer font-khmer"
        >
          <FolderUp className="w-4 h-4 text-[#E5007E]" />
          នាំចូល Excel / CSV / Paste
        </button>

        <button
          type="button"
          onClick={onExportAllExcel}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer shadow-xs font-khmer"
        >
          <FileSpreadsheet className="w-4 h-4" />
          ទាញយក Excel គ្រប់ថ្នាក់ (.xlsx)
        </button>

        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={onBackupJson}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-medium transition cursor-pointer font-khmer"
            title="រក្សាទុកទិន្នន័យទាំងអស់ជា JSON Backup"
          >
            <Download className="w-3.5 h-3.5" />
            Backup
          </button>
          <button
            type="button"
            onClick={onResetSampleData}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-slate-200 text-slate-600 hover:text-amber-700 text-[11px] font-medium transition cursor-pointer font-khmer"
            title="ផ្ទុកទិន្នន័យដើម ៥ ថ្នាក់ឡើងវិញ"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ទិន្នន័យដើម
          </button>
        </div>
      </div>
    </aside>
  );
};
