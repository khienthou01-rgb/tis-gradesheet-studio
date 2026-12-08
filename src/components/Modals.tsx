import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardPaste,
  FileUp,
  Info,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AuditIssue,
  GradeRule,
  GradeSheet,
  ProgramType,
  SubjectColumn,
  TermCode,
} from '../types/gradebook';
import {
  DEFAULT_GRADE_SCALE,
  inferTermFromMonth,
  KHMER_MONTHS,
  MOEYS_GRADE_SCALE,
  SUBJECT_PRESETS,
  TERM_LIST,
  TERM_META,
  uid,
} from '../utils/calculations';
import { importWorkbookFile, parsePastedRosterOrTable } from '../utils/importParser';

/* ============================================================================
 * 1. Create New Class Modal
 * ==========================================================================*/
interface CreateClassModalProps {
  onClose: () => void;
  onCreate: (sheet: GradeSheet) => void;
}

export const CreateClassModal: React.FC<CreateClassModalProps> = ({ onClose, onCreate }) => {
  const [gradeLevel, setGradeLevel] = useState('Grade 2');
  const [tabName, setTabName] = useState('');
  const [month, setMonth] = useState<string>('វិច្ឆិកា');
  const [term, setTerm] = useState<TermCode>(() => inferTermFromMonth('វិច្ឆិកា'));
  const [year, setYear] = useState('2026');
  const [presetId, setPresetId] = useState(SUBJECT_PRESETS[0].id);
  const [initialRows, setInitialRows] = useState(10);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = SUBJECT_PRESETS.find((p) => p.id === presetId) ?? SUBJECT_PRESETS[0];
    const subjects: SubjectColumn[] = preset.subjects.map((s) => ({
      ...s,
      id: uid('subj'),
    }));

    const students = Array.from({ length: Math.max(1, initialRows) }, (_, i) => ({
      id: uid('st'),
      studentNo: i + 1,
      name: '',
      gender: '' as const,
      scores: Object.fromEntries(subjects.map((s) => [s.id, null])),
      remarks: '',
    }));

    const finalGrade = gradeLevel.trim() || 'Grade 1';
    const newSheet: GradeSheet = {
      id: uid('sheet'),
      tabName: tabName.trim() || `${finalGrade} (${month})`,
      schoolName: 'សាលាអន្តរជាតិ ធានស៊ីន - Tian Xin International School',
      program: preset.program,
      gradeLevel: finalGrade,
      examType: 'ប្រចាំខែ',
      term,
      month,
      resultMonth: month,
      year: year.trim() || '2026',
      subjectGroupTitle: preset.groupTitle,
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
        padToRows: 20,
        highlightTop3: true,
        colorMode: 'branded',
        lunarDateText: 'ថ្ងៃ................ ខែ.......... ឆ្នាំមមី ព.ស. ២៥៧០',
        locationPrefix: 'ធ្វើនៅ................ ថ្ងៃទី......',
        signatureMonth: month,
        signatureYear: year.trim() || '2026',
        principalTitle: 'នាយកសាលា',
        principalName: '',
        teacherTitle: 'គ្រូបន្ទុកថ្នាក់',
        teacherName: '',
      },
      updatedAt: new Date().toISOString(),
    };

    onCreate(newSheet);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-[#3A0B2E] to-[#6B1551] text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold font-khmer">បង្កើតតារាងពិន្ទុថ្នាក់ថ្មី</h2>
            <p className="text-xs text-pink-200 font-khmer">
              ជ្រើសរើសកម្រិតថ្នាក់ ខែ និងឈុតមុខវិជ្ជា
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 font-khmer">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ឈ្មោះថ្នាក់ (Grade / Class)
              </label>
              <input
                type="text"
                required
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="ឧ. Grade 2, Grade 5A"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/30 focus:border-[#E5007E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ឈ្មោះ Tab (ជាជម្រើស)
              </label>
              <input
                type="text"
                value={tabName}
                onChange={(e) => setTabName(e.target.value)}
                placeholder={`${gradeLevel} (${month})`}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/30 focus:border-[#E5007E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                វគ្គសិក្សា (Term)
              </label>
              <select
                value={term}
                onChange={(e) => setTerm(e.target.value as TermCode)}
                className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-pink-500/30 focus:border-[#E5007E]"
              >
                {TERM_LIST.map((t) => (
                  <option key={t} value={t}>
                    {t} ({TERM_META[t].short})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ប្រចាំខែ</label>
              <select
                value={month}
                onChange={(e) => {
                  const m = e.target.value;
                  setMonth(m);
                  setTerm(inferTermFromMonth(m));
                }}
                className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-pink-500/30 focus:border-[#E5007E]"
              >
                {KHMER_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ឆ្នាំ</label>
              <input
                type="text"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/30 focus:border-[#E5007E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ជួរសិស្សដំបូង</label>
              <input
                type="number"
                min={1}
                max={60}
                value={initialRows}
                onChange={(e) => setInitialRows(Number(e.target.value) || 5)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/30 focus:border-[#E5007E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ជ្រើសរើសឈុតមុខវិជ្ជា (Subject Preset)
            </label>
            <div className="space-y-1.5">
              {SUBJECT_PRESETS.map((preset) => (
                <label
                  key={preset.id}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                    presetId === preset.id
                      ? 'border-[#E5007E] bg-pink-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="preset"
                    checked={presetId === preset.id}
                    onChange={() => setPresetId(preset.id)}
                    className="mt-1 accent-[#E5007E]"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800">{preset.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {preset.subjects.map((s) => s.name).join(' • ')}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#E5007E] hover:bg-[#c8006e] text-white shadow-sm cursor-pointer"
            >
              បង្កើតតារាង
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Subject & Grading Settings Modal
 * ==========================================================================*/
interface SubjectSettingsModalProps {
  sheet: GradeSheet;
  onClose: () => void;
  onSave: (updated: Partial<GradeSheet>) => void;
}

export const SubjectSettingsModal: React.FC<SubjectSettingsModalProps> = ({
  sheet,
  onClose,
  onSave,
}) => {
  const [tab, setTab] = useState<'subjects' | 'grading'>('subjects');
  const [subjects, setSubjects] = useState<SubjectColumn[]>(() => sheet.subjects.map((s) => ({ ...s })));
  const [groupTitle, setGroupTitle] = useState(sheet.subjectGroupTitle);
  const [program, setProgram] = useState<ProgramType>(sheet.program);
  const [passThreshold, setPassThreshold] = useState(sheet.passThreshold);
  const [gradeScale, setGradeScale] = useState<GradeRule[]>(() =>
    sheet.gradeScale.map((g) => ({ ...g }))
  );

  const addSubject = () => {
    setSubjects((prev) => [
      ...prev,
      { id: uid('subj'), name: `New Subject ${prev.length + 1}`, maxScore: 100, weight: 1 },
    ]);
  };

  const moveSubject = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= subjects.length) return;
    const copy = [...subjects];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setSubjects(copy);
  };

  const applyPreset = (presetId: string) => {
    const preset = SUBJECT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setGroupTitle(preset.groupTitle);
    setProgram(preset.program);
    setSubjects(
      preset.subjects.map((ps, idx) => ({
        ...ps,
        id: subjects[idx]?.id ?? uid('subj'),
      }))
    );
  };

  const handleSave = () => {
    onSave({
      subjects,
      subjectGroupTitle: groupTitle.trim() || 'Core Subjects',
      program,
      passThreshold,
      gradeScale,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-4 bg-gradient-to-r from-[#3A0B2E] to-[#6B1551] text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold font-khmer">កំណត់មុខវិជ្ជា និងខ្នាតនិទ្ទេស</h2>
            <p className="text-xs text-pink-200 font-khmer">
              {sheet.tabName} • កែឈ្មោះ បន្ថែម លុប រៀបលំដាប់មុខវិជ្ជា និងពិន្ទុជាប់/ធ្លាក់
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 flex gap-2 font-khmer">
          <button
            type="button"
            onClick={() => setTab('subjects')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              tab === 'subjects'
                ? 'border-[#E5007E] text-[#E5007E]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            មុខវិជ្ជា ({subjects.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('grading')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              tab === 'grading'
                ? 'border-[#E5007E] text-[#E5007E]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            ខ្នាតនិទ្ទេស (A–F) និងពិន្ទុជាប់
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4 font-khmer">
          {tab === 'subjects' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ចំណងជើងក្រុមមុខវិជ្ជា (Grouped Header)
                  </label>
                  <input
                    type="text"
                    value={groupTitle}
                    onChange={(e) => setGroupTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#E5007E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">កម្មវិធី</label>
                  <select
                    value={program}
                    onChange={(e) => setProgram(e.target.value as ProgramType)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#E5007E]"
                  >
                    <option value="English">English</option>
                    <option value="Chinese">Chinese (ភាសាចិន)</option>
                    <option value="Khmer">Khmer (ភាសាខ្មែរ)</option>
                    <option value="General">General</option>
                  </select>
                </div>
              </div>

              {/* Quick Preset Bar */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="text-[11px] font-semibold text-slate-500 mb-2">
                  ប្តូរឈុតមុខវិជ្ជារហ័ស (Presets)៖
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUBJECT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p.id)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-pink-50 border border-slate-200 hover:border-pink-300 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject Rows */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700">
                  ឈុតកម្រិតនិទ្ទេសស្តង់ដារ (Grade Scale Presets)៖
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setGradeScale(DEFAULT_GRADE_SCALE.map((r) => ({ ...r })));
                      setPassThreshold(50);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-pink-50 border border-slate-200 hover:border-pink-300 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    ស្តង់ដារអន្តរជាតិ (A≥90, B≥80, C≥70, D≥60, E≥50)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGradeScale(MOEYS_GRADE_SCALE.map((r) => ({ ...r })));
                      setPassThreshold(50);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[11px] font-semibold text-amber-900 cursor-pointer"
                  >
                    ស្តង់ដារក្រសួង MoEYS (A≥85, B≥70, C≥50, F&lt;50)
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 px-2 text-[11px] font-semibold text-slate-500">
                  <div className="col-span-6">ឈ្មោះមុខវិជ្ជា</div>
                  <div className="col-span-2 text-center">ពិន្ទុពេញ</div>
                  <div className="col-span-2 text-center">មេគុណ</div>
                  <div className="col-span-2 text-right">សកម្មភាព</div>
                </div>

                {subjects.map((subj, idx) => (
                  <div
                    key={subj.id}
                    className="grid grid-cols-12 gap-2 items-center bg-white border border-slate-200 rounded-xl p-2"
                  >
                    <div className="col-span-6">
                      <input
                        type="text"
                        value={subj.name}
                        onChange={(e) => {
                          const copy = [...subjects];
                          copy[idx] = { ...copy[idx], name: e.target.value };
                          setSubjects(copy);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={subj.maxScore}
                        onChange={(e) => {
                          const copy = [...subjects];
                          copy[idx] = { ...copy[idx], maxScore: Number(e.target.value) || 100 };
                          setSubjects(copy);
                        }}
                        className="w-full px-2 py-1.5 text-xs text-center rounded-lg border border-slate-200 tabular-nums"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min={0.5}
                        max={10}
                        step={0.5}
                        value={subj.weight}
                        onChange={(e) => {
                          const copy = [...subjects];
                          copy[idx] = { ...copy[idx], weight: Number(e.target.value) || 1 };
                          setSubjects(copy);
                        }}
                        className="w-full px-2 py-1.5 text-xs text-center rounded-lg border border-slate-200 tabular-nums"
                      />
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => moveSubject(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSubject(idx, 1)}
                        disabled={idx === subjects.length - 1}
                        className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubjects((prev) => prev.filter((s) => s.id !== subj.id))}
                        disabled={subjects.length <= 1}
                        className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addSubject}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-300 hover:border-[#E5007E] hover:bg-pink-50/40 text-xs font-semibold text-slate-600 hover:text-[#E5007E] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  បន្ថែមមុខវិជ្ជាថ្មី
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-amber-900">
                    មធ្យមភាគជាប់ (Pass Threshold)
                  </div>
                  <div className="text-[11px] text-amber-800">
                    សិស្សដែលមានមធ្យមភាគ ≥ ចំនួននេះ ត្រូវបានរាប់ថាជាប់មធ្យមភាគ
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={passThreshold}
                  onChange={(e) => setPassThreshold(Number(e.target.value) || 50)}
                  className="w-20 px-3 py-1.5 text-sm font-bold text-center rounded-lg border border-amber-300 bg-white tabular-nums"
                />
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700">
                  ឈុតកម្រិតនិទ្ទេសស្តង់ដារ (Grade Scale Presets)៖
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setGradeScale(DEFAULT_GRADE_SCALE.map((r) => ({ ...r })));
                      setPassThreshold(50);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-pink-50 border border-slate-200 hover:border-pink-300 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    ស្តង់ដារអន្តរជាតិ (A≥90, B≥80, C≥70, D≥60, E≥50)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGradeScale(MOEYS_GRADE_SCALE.map((r) => ({ ...r })));
                      setPassThreshold(50);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[11px] font-semibold text-amber-900 cursor-pointer"
                  >
                    ស្តង់ដារក្រសួង MoEYS (A≥85, B≥70, C≥50, F&lt;50)
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 px-2 text-[11px] font-semibold text-slate-500">
                  <div className="col-span-2">និទ្ទេស</div>
                  <div className="col-span-3">មធ្យមភាគអប្បបរមា (≥)</div>
                  <div className="col-span-5">ការពណ៌នាជាភាសាខ្មែរ</div>
                  <div className="col-span-2 text-center">ពណ៌</div>
                </div>
                {gradeScale.map((rule, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center bg-white border border-slate-200 rounded-xl p-2"
                  >
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={rule.grade}
                        onChange={(e) => {
                          const copy = [...gradeScale];
                          copy[idx] = { ...copy[idx], grade: e.target.value };
                          setGradeScale(copy);
                        }}
                        className="w-full px-2 py-1 text-xs font-bold text-center rounded-lg border border-slate-200"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        value={rule.minAverage}
                        onChange={(e) => {
                          const copy = [...gradeScale];
                          copy[idx] = { ...copy[idx], minAverage: Number(e.target.value) };
                          setGradeScale(copy);
                        }}
                        className="w-full px-2 py-1 text-xs text-center rounded-lg border border-slate-200 tabular-nums"
                      />
                    </div>
                    <div className="col-span-5">
                      <input
                        type="text"
                        value={rule.labelKh}
                        onChange={(e) => {
                          const copy = [...gradeScale];
                          copy[idx] = { ...copy[idx], labelKh: e.target.value };
                          setGradeScale(copy);
                        }}
                        className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200"
                      />
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <input
                        type="color"
                        value={rule.colorHex}
                        onChange={(e) => {
                          const copy = [...gradeScale];
                          copy[idx] = { ...copy[idx], colorHex: e.target.value };
                          setGradeScale(copy);
                        }}
                        className="w-8 h-7 rounded cursor-pointer border-0"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-end gap-2 font-khmer">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
          >
            បោះបង់
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#E5007E] hover:bg-[#c8006e] text-white shadow-sm cursor-pointer"
          >
            រក្សាទុកការកំណត់
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Import / Smart Paste Modal
 * ==========================================================================*/
interface ImportModalProps {
  activeSheet: GradeSheet;
  onClose: () => void;
  onImportSheets: (sheets: GradeSheet[], mode: 'merge' | 'append' | 'replace') => void;
  onAppendStudents: (students: GradeSheet['students']) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  activeSheet,
  onClose,
  onImportSheets,
  onAppendStudents,
}) => {
  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [pasteText, setPasteText] = useState('');
  const [importAction, setImportAction] = useState<'merge' | 'append' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    try {
      const sheets = await importWorkbookFile(file);
      if (sheets.length === 0) {
        setError('រកមិនឃើញតារាងពិន្ទុក្នុងឯកសារនេះទេ។ សូមពិនិត្យក្បាលជួរឈរ (ល.រ, គោត្តនាម និង នាម)។');
        return;
      }
      onImportSheets(sheets, importAction);
      setSuccessMsg(`នាំចូលជោគជ័យចំនួន ${sheets.length} ថ្នាក់!`);
      setTimeout(onClose, 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការអានឯកសារ។');
    }
  };

  const handlePasteSubmit = () => {
    setError(null);
    if (!pasteText.trim()) {
      setError('សូម Paste ទិន្នន័យជាមុនសិន។');
      return;
    }
    const { students, fullSheets } = parsePastedRosterOrTable(pasteText, activeSheet.subjects);
    if (fullSheets.length > 0) {
      onImportSheets(fullSheets, importAction);
      onClose();
      return;
    }
    if (students.length > 0) {
      onAppendStudents(students);
      onClose();
      return;
    }
    setError('មិនអាចញែកទិន្នន័យបានទេ។ សូម Copy ជួរសិស្សពី Excel ឬ Google Sheets រួច Paste។');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden font-khmer">
        <div className="px-5 py-4 bg-gradient-to-r from-[#3A0B2E] to-[#6B1551] text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">នាំចូលទិន្នន័យ (Excel / CSV / Paste / Backup)</h2>
            <p className="text-xs text-pink-200">
              ស្គាល់តារាងពិន្ទុ TIS ដោយស្វ័យប្រវត្តិ (ទោះមានច្រើនថ្នាក់ក្នុងឯកសារតែមួយក៏ដោយ!)
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 border-b border-slate-200 flex gap-2">
          <button
            type="button"
            onClick={() => setMode('file')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              mode === 'file'
                ? 'border-[#E5007E] text-[#E5007E]'
                : 'border-transparent text-slate-500'
            }`}
          >
            <FileUp className="w-3.5 h-3.5" />
            បញ្ចូលឯកសារ (.xlsx / .csv / .json)
          </button>
          <button
            type="button"
            onClick={() => setMode('paste')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              mode === 'paste'
                ? 'border-[#E5007E] text-[#E5007E]'
                : 'border-transparent text-slate-500'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Copy & Paste ពី Excel / Google Sheets
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="font-semibold text-slate-700">របៀបនាំចូល៖</span>
            <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-[#3A0B2E]">
              <input
                type="radio"
                checked={importAction === 'merge'}
                onChange={() => setImportAction('merge')}
                className="accent-[#E5007E]"
              />
              រួមបញ្ចូលឆ្លាតវៃ (Merge — ណែនាំសម្រាប់រដ្ឋបាល)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                checked={importAction === 'append'}
                onChange={() => setImportAction('append')}
                className="accent-[#E5007E]"
              />
              បន្ថែមជាថ្នាក់ថ្មី
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                checked={importAction === 'replace'}
                onChange={() => setImportAction('replace')}
                className="accent-[#E5007E]"
              />
              ជំនួសទាំងអស់
            </label>
          </div>

          {mode === 'file' ? (
            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileChange(e.dataTransfer.files[0]);
              }}
              className="border-2 border-dashed border-slate-300 hover:border-[#E5007E] hover:bg-pink-50/30 rounded-2xl p-10 text-center cursor-pointer transition"
            >
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv,.json"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
              <FileUp className="w-10 h-10 text-[#E5007E] mx-auto mb-3" />
              <div className="text-sm font-bold text-slate-800">
                ចុចជ្រើសរើស ឬ អូសឯកសារមកទម្លាក់ទីនេះ
              </div>
              <div className="text-xs text-slate-500 mt-1">
                គាំទ្រ Excel (.xlsx, .xls), CSV (រួមទាំង CSV ដែលមានច្រើនថ្នាក់) និង JSON Backup
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs text-slate-600">
                Paste តារាងពេញពី CSV/Excel ដើម្បីបង្កើតថ្នាក់ថ្មី ឬ Paste បញ្ជីឈ្មោះសិស្ស (
                <code className="bg-slate-100 px-1 rounded">ឈ្មោះ [Tab] M/F [Tab] ពិន្ទុ...</code>
                ) ដើម្បីបន្ថែមចូលក្នុង <strong>{activeSheet.tabName}</strong>៖
              </div>
              <textarea
                rows={8}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`ឧទាហរណ៍:\nSok Dara\tM\t85\t90\t88\t92\nChan Bopha\tF\t91\t87\t94\t89`}
                className="w-full p-3 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-pink-500/25 focus:border-[#E5007E]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handlePasteSubmit}
                  className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#E5007E] hover:bg-[#c8006e] text-white cursor-pointer"
                >
                  ញែក និងបញ្ចូលទិន្នន័យ
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {successMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. Smart Audit Drawer Modal
 * ==========================================================================*/
interface AuditModalProps {
  sheetName: string;
  issues: AuditIssue[];
  onClose: () => void;
  onAutoFixAll: () => void;
  onJumpToStudent?: (studentId: string) => void;
}

export const AuditModal: React.FC<AuditModalProps> = ({
  sheetName,
  issues,
  onClose,
  onAutoFixAll,
  onJumpToStudent,
}) => {
  const fixableCount = issues.filter((i) => i.canAutoFix).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col font-khmer">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E5007E]" />
              ប្រព័ន្ធពិនិត្យកំហុសស្វ័យប្រវត្តិ (Smart Audit)
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">{sheetName}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {fixableCount > 0 && (
          <div className="px-5 py-3 bg-pink-50 border-b border-pink-100 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#3A0B2E]">
              មាន {fixableCount} ចំណុចអាចជួសជុលដោយស្វ័យប្រវត្តិ!
            </span>
            <button
              type="button"
              onClick={onAutoFixAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E5007E] hover:bg-[#c8006e] text-white text-xs font-semibold cursor-pointer shadow-xs"
            >
              <Wrench className="w-3.5 h-3.5" />
              ជួសជុលភ្លាម
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {issues.length === 0 ? (
            <div className="text-center py-16">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <div className="text-sm font-bold text-slate-800">តារាងនេះស្អាតល្អ ១០០%!</div>
              <div className="text-xs text-slate-500 mt-1">
                មិនមានកំហុសខែ លេខរៀង ភេទ ឬពិន្ទុលើសកំណត់ទេ។
              </div>
            </div>
          ) : (
            issues.map((issue) => {
              const style =
                issue.severity === 'error'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : issue.severity === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-sky-50 border-sky-200 text-sky-900';

              const Icon =
                issue.severity === 'error'
                  ? AlertCircle
                  : issue.severity === 'warning'
                    ? AlertTriangle
                    : Info;

              return (
                <div
                  key={issue.id}
                  onClick={() => {
                    if (issue.studentId && onJumpToStudent) {
                      onJumpToStudent(issue.studentId);
                      onClose();
                    }
                  }}
                  className={`p-3 rounded-xl border text-xs transition ${style} ${
                    issue.studentId && onJumpToStudent
                      ? 'cursor-pointer hover:shadow-xs hover:brightness-[0.98]'
                      : ''
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold flex items-center justify-between gap-2">
                        <span>{issue.titleKh}</span>
                        {issue.studentId && onJumpToStudent && (
                          <span className="text-[10px] underline opacity-80 shrink-0">
                            ទៅកាន់ជួរ →
                          </span>
                        )}
                      </div>
                      <div className="opacity-85 mt-0.5 leading-relaxed">{issue.detailKh}</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
