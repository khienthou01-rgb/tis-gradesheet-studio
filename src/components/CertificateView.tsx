import React, { useMemo, useState } from 'react';
import { Award, Layers, Medal, Palette, Printer, Sparkles, Users } from 'lucide-react';
import type { ComputedStudentResult, GradeSheet } from '../types/gradebook';
import { formatAvg } from '../utils/calculations';

interface CertificateViewProps {
  sheet: GradeSheet;
  rows: ComputedStudentResult[];
  selectedStudentId: string | null;
  onSelectStudentId: (id: string) => void;
}

type CertStyle = 'modern-wave' | 'royal-frame';
type CertTemplate = 'bilingual' | 'khmer' | 'english';
type CertThemeKey =
  | 'tis-uniform'
  | 'crimson-gold'
  | 'tis-royal'
  | 'imperial-navy'
  | 'emerald-gold';
type AwardPresetKey =
  | 'monthly-honor'
  | 'semester-star'
  | 'best-conduct'
  | 'completion'
  | 'participation';
type SelectionScope = 'top3' | 'top5' | 'gradeA' | 'all' | 'single';

const KHMER_TO_ENGLISH_MONTH: Record<string, string> = {
  មករា: 'January',
  កុម្ភៈ: 'February',
  មីនា: 'March',
  មេសា: 'April',
  ឧសភា: 'May',
  មិថុនា: 'June',
  កក្កដា: 'July',
  សីហា: 'August',
  កញ្ញា: 'September',
  តុលា: 'October',
  វិច្ឆិកា: 'November',
  ធ្នូ: 'December',
};

function toKhmerDigits(input: string | number): string {
  const map = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(input).replace(/[0-9]/g, (d) => map[Number(d)]);
}

function toEnglishOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function hasKhmerChars(text: string): boolean {
  return /[\u1780-\u17FF]/.test(text);
}

interface CertTheme {
  labelKh: string;
  primary: string;
  primaryDeep: string;
  accent: string;
  waveCream: string;
  waveSand: string;
  waveHighlight: string;
  gold: string;
  goldBright: string;
  goldDark: string;
  paper: string;
  pillBg: string;
  ribbonLeft: string;
  ribbonRight: string;
  studentNameColor?: string;
  rosetteColor?: string;
  topRibbonStart?: string;
  topRibbonMid?: string;
  topRibbonEnd?: string;
  facetTint?: string;
}

const CERT_THEMES: Record<CertThemeKey, CertTheme> = {
  'tis-uniform': {
    labelKh: 'ឯកសណ្ឋានសាលា TIS ផ្កាឈូក-សូកូឡា ★ (TIS Uniform)',
    primary: '#592C1E',
    primaryDeep: '#3A1B12',
    accent: '#C91E73',
    waveCream: '#FDECF4',
    waveSand: '#F1A6C7',
    waveHighlight: '#7C422E',
    gold: '#C6933A',
    goldBright: '#F8E1A2',
    goldDark: '#7D4E24',
    paper: '#FFFCFD',
    pillBg: '#FDF2F8',
    ribbonLeft: '#592C1E',
    ribbonRight: '#C91E73',
    studentNameColor: '#C2186A',
    rosetteColor: '#C91E73',
    topRibbonStart: '#E23B8C',
    topRibbonMid: '#BD1A69',
    topRibbonEnd: '#68213A',
    facetTint: '#F9F2F5',
  },
  'crimson-gold': {
    labelKh: 'ក្រហម-មាស ស្តង់ដារផ្លូវការ (Crimson & Gold)',
    primary: '#9B0E16',
    primaryDeep: '#6A050B',
    accent: '#B91C1C',
    waveCream: '#F4E6D1',
    waveSand: '#E8D2AE',
    waveHighlight: '#D41920',
    gold: '#C4953B',
    goldBright: '#F6DF98',
    goldDark: '#8F6417',
    paper: '#FFFDF8',
    pillBg: '#FFF5F5',
    ribbonLeft: '#8C0B13',
    ribbonRight: '#B91C1C',
  },
  'tis-royal': {
    labelKh: 'ពណ៌សាលា TIS ស្វាយ-ផ្កាឈូក-មាស (TIS Royal)',
    primary: '#7A0B4B',
    primaryDeep: '#3A0B2E',
    accent: '#C9006E',
    waveCream: '#F7E7F0',
    waveSand: '#E9CBE0',
    waveHighlight: '#E5007E',
    gold: '#C58B1E',
    goldBright: '#F6D365',
    goldDark: '#8F5E0C',
    paper: '#FFFDF9',
    pillBg: '#FDF2F8',
    ribbonLeft: '#3A0B2E',
    ribbonRight: '#D80073',
  },
  'imperial-navy': {
    labelKh: 'ខៀវរាជវង្ស-មាស អន្តរជាតិ (Imperial Navy)',
    primary: '#122957',
    primaryDeep: '#091736',
    accent: '#1D4ED8',
    waveCream: '#EDF2F9',
    waveSand: '#D7E2F0',
    waveHighlight: '#2563EB',
    gold: '#BE8F2A',
    goldBright: '#F5DA84',
    goldDark: '#825E10',
    paper: '#FEFEFC',
    pillBg: '#EFF6FF',
    ribbonLeft: '#0E224A',
    ribbonRight: '#1E40AF',
  },
  'emerald-gold': {
    labelKh: 'បៃតងមរកត-មាស ប្រណីត (Royal Emerald)',
    primary: '#0E513D',
    primaryDeep: '#073326',
    accent: '#15803D',
    waveCream: '#EDF5F0',
    waveSand: '#D4E6DB',
    waveHighlight: '#16A34A',
    gold: '#C29232',
    goldBright: '#F5DC8B',
    goldDark: '#876012',
    paper: '#FEFFFD',
    pillBg: '#ECFDF5',
    ribbonLeft: '#0B3F2F',
    ribbonRight: '#15803D',
  },
};

interface AwardPreset {
  labelKh: string;
  khTitle: string;
  khBadge: string;
  enTitle: string;
  enSubtitle: string;
  enSubtitleTitle: string;
  buildKhCitation: (
    sheet: GradeSheet,
    r: ComputedStudentResult,
    showStats: boolean
  ) => string;
  buildEnCitation: (
    sheet: GradeSheet,
    r: ComputedStudentResult,
    showStats: boolean
  ) => string;
}

const AWARD_PRESETS: Record<AwardPresetKey, AwardPreset> = {
  'monthly-honor': {
    labelKh: 'សិស្សពូកែប្រចាំខែ (Achievement)',
    khTitle: 'ប័ណ្ណសរសើរ',
    khBadge: 'សិស្សពូកែប្រចាំខែ',
    enTitle: 'CERTIFICATE',
    enSubtitle: 'OF ACHIEVEMENT',
    enSubtitleTitle: 'Of Achievement',
    buildKhCitation: (sheet, r, showStats) => {
      const rankPart =
        showStats && r.rank !== null
          ? ` ទទួលបានចំណាត់ថ្នាក់លេខ ${toKhmerDigits(r.rank)}`
          : '';
      const scorePart =
        showStats && r.average !== null
          ? ` ដោយមានមធ្យមភាគ ${formatAvg(r.average)} និងនិទ្ទេស ${r.grade}`
          : '';
      return `សិស្សថ្នាក់ ${sheet.gradeLevel} ដែលបានខិតខំប្រឹងប្រែងរៀនសូត្រយ៉ាងសកម្ម${rankPart}${scorePart} ក្នុងការប្រឡង${sheet.examType} ${sheet.month} ឆ្នាំសិក្សា ${sheet.printConfig.academicYear || '២០២៥-២០២៦'} ។`;
    },
    buildEnCitation: (sheet, r, showStats) => {
      const enMonth = KHMER_TO_ENGLISH_MONTH[sheet.month] || sheet.month;
      const rankPart =
        showStats && r.rank !== null ? ` — achieving ${toEnglishOrdinal(r.rank)} Place` : '';
      return `In recognition of outstanding academic dedication and excellence in ${sheet.gradeLevel}${rankPart} during the ${enMonth} ${sheet.year} Examination at Tian Xin International School.`;
    },
  },
  'semester-star': {
    labelKh: 'សិស្សឆ្នើមប្រចាំឆមាស (Academic Excellence)',
    khTitle: 'ប័ណ្ណសរសើរសិស្សឆ្នើម',
    khBadge: 'សិស្សឆ្នើមប្រចាំឆមាស',
    enTitle: 'CERTIFICATE',
    enSubtitle: 'OF EXCELLENCE',
    enSubtitleTitle: 'Of Excellence',
    buildKhCitation: (sheet, r, showStats) => {
      const rankPart =
        showStats && r.rank !== null
          ? ` និងទទួលបានចំណាត់ថ្នាក់លេខ ${toKhmerDigits(r.rank)}`
          : '';
      const scorePart =
        showStats && r.average !== null ? ` (មធ្យមភាគ ${formatAvg(r.average)})` : '';
      return `សិស្សថ្នាក់ ${sheet.gradeLevel} ដែលមានលទ្ធផលសិក្សាឆ្នើម${rankPart}${scorePart} និងជាគំរូល្អក្នុងថ្នាក់ សម្រាប់ឆ្នាំសិក្សា ${sheet.printConfig.academicYear || '២០២៥-២០២៦'} ។`;
    },
    buildEnCitation: (sheet, r, showStats) => {
      const rankPart =
        showStats && r.rank !== null ? ` ranking ${toEnglishOrdinal(r.rank)} in class` : '';
      return `Awarded for remarkable scholarship, perseverance, and high academic honors in ${sheet.gradeLevel}${rankPart} for the Academic Year ${sheet.year}.`;
    },
  },
  'best-conduct': {
    labelKh: 'សិស្សគំរូ និងវិន័យល្អ (Appreciation)',
    khTitle: 'ប័ណ្ណសរសើរសិស្សគំរូ',
    khBadge: 'សិស្សគំរូ និងវិន័យល្អ',
    enTitle: 'CERTIFICATE',
    enSubtitle: 'OF APPRECIATION',
    enSubtitleTitle: 'Of Appreciation',
    buildKhCitation: (sheet) =>
      `សិស្សថ្នាក់ ${sheet.gradeLevel} ដែលមានសីលធម៌ល្អ គោរពវិន័យសាលា មានភាពឧស្សាហ៍ព្យាយាម និងជាគំរូល្អសម្រាប់មិត្តរួមថ្នាក់ ក្នុងខែ ${sheet.month} ឆ្នាំ ${toKhmerDigits(sheet.year)} ។`,
    buildEnCitation: (sheet) => {
      const enMonth = KHMER_TO_ENGLISH_MONTH[sheet.month] || sheet.month;
      return `Presented in appreciation of exemplary character, kindness, respect, and outstanding classroom conduct in ${sheet.gradeLevel} during ${enMonth} ${sheet.year}.`;
    },
  },
  completion: {
    labelKh: 'វិញ្ញាបនបត្របញ្ចប់វគ្គ (Completion)',
    khTitle: 'វិញ្ញាបនបត្របញ្ជាក់ការសិក្សា',
    khBadge: 'បញ្ចប់វគ្គសិក្សាដោយជោគជ័យ',
    enTitle: 'CERTIFICATE',
    enSubtitle: 'OF COMPLETION',
    enSubtitleTitle: 'Of Completion',
    buildKhCitation: (sheet, r, showStats) => {
      const gradePart =
        showStats && r.average !== null ? ` ដោយទទួលបាននិទ្ទេស ${r.grade}` : '';
      return `បានបញ្ចប់កម្មវិធីសិក្សា ${sheet.subjectGroupTitle} កម្រិត ${sheet.gradeLevel} ដោយជោគជ័យ${gradePart} ក្នុងឆ្នាំសិក្សា ${sheet.printConfig.academicYear || '២០២៥-២០២៦'} ។`;
    },
    buildEnCitation: (sheet, r, showStats) => {
      const gradePart = showStats && r.average !== null ? ` with Grade ${r.grade}` : '';
      return `Has successfully completed the ${sheet.subjectGroupTitle} curriculum for ${sheet.gradeLevel}${gradePart} at Tian Xin International School.`;
    },
  },
  participation: {
    labelKh: 'វិញ្ញាបនបត្រចូលរួម (Participation)',
    khTitle: 'លិខិតសរសើរការចូលរួម',
    khBadge: 'ការចូលរួមយ៉ាងសកម្ម',
    enTitle: 'CERTIFICATE',
    enSubtitle: 'OF PARTICIPATION',
    enSubtitleTitle: 'Of Participation',
    buildKhCitation: (sheet) =>
      `សិស្សថ្នាក់ ${sheet.gradeLevel} ដែលបានចូលរួមយ៉ាងសកម្មក្នុងកម្មវិធីសិក្សា និងសកម្មភាពរបស់សាលាអន្តរជាតិ ធានស៊ីន ក្នុងខែ ${sheet.month} ឆ្នាំ ${toKhmerDigits(sheet.year)} ។`,
    buildEnCitation: (sheet) => {
      const enMonth = KHMER_TO_ENGLISH_MONTH[sheet.month] || sheet.month;
      return `For active and enthusiastic participation in the ${sheet.subjectGroupTitle} program for ${sheet.gradeLevel} during ${enMonth} ${sheet.year} at Tian Xin International School.`;
    },
  },
};

/* ============================================================================
 * STYLE 1 (DEFAULT): MODERN SWEEPING-WAVE OFFICIAL SCHOOL CERTIFICATE SVG
 * Inspired directly by modern bright white faceted paper + layered left
 * cream/gold/crimson sweeping curves + flowing bottom-right silk gold ribbon
 * ==========================================================================*/
const ModernWaveBackgroundSvg: React.FC<{
  theme: CertTheme;
  uidSuffix: string;
}> = ({ theme, uidSuffix }) => {
  const goldWaveId = `mwGold-${uidSuffix}`;
  const crimsonWaveId = `mwCrimson-${uidSuffix}`;
  const deepFoldId = `mwFold-${uidSuffix}`;
  const silkLineId = `mwSilk-${uidSuffix}`;
  const facetGradId = `mwFacet-${uidSuffix}`;
  const ribbonTopId = `mwRibTop-${uidSuffix}`;
  const ribbonBotId = `mwRibBot-${uidSuffix}`;
  const shadowId = `mwShadow-${uidSuffix}`;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      viewBox="0 0 1123 794"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={facetGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.facetTint || '#EFF2F7'} stopOpacity="0.85" />
          <stop offset="50%" stopColor="#FDFBFC" stopOpacity="0.65" />
          <stop offset="100%" stopColor={theme.facetTint || '#E9EDF5'} stopOpacity="0.7" />
        </linearGradient>

        <linearGradient id={goldWaveId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.goldDark} />
          <stop offset="32%" stopColor={theme.gold} />
          <stop offset="60%" stopColor={theme.goldBright} />
          <stop offset="100%" stopColor={theme.gold} />
        </linearGradient>

        <linearGradient id={crimsonWaveId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.waveHighlight} />
          <stop offset="48%" stopColor={theme.primary} />
          <stop offset="100%" stopColor={theme.primaryDeep} />
        </linearGradient>

        <linearGradient id={deepFoldId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={theme.primaryDeep} />
          <stop offset="100%" stopColor={theme.primary} />
        </linearGradient>

        <linearGradient id={silkLineId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={theme.gold} />
          <stop offset="35%" stopColor="#F3D6B3" />
          <stop offset="68%" stopColor={theme.goldBright} />
          <stop offset="100%" stopColor={theme.goldDark} />
        </linearGradient>

        <linearGradient id={ribbonTopId} x1="0%" y1="0%" x2="100%" y2="80%">
          <stop offset="0%" stopColor={theme.topRibbonEnd || theme.primaryDeep} />
          <stop offset="45%" stopColor={theme.topRibbonStart || theme.waveHighlight} />
          <stop offset="78%" stopColor={theme.topRibbonMid || theme.primary} />
          <stop offset="100%" stopColor={theme.topRibbonEnd || theme.primaryDeep} />
        </linearGradient>

        <linearGradient id={ribbonBotId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={theme.waveHighlight} />
          <stop offset="50%" stopColor={theme.primary} />
          <stop offset="100%" stopColor={theme.primaryDeep} />
        </linearGradient>

        <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="2" dy="4" stdDeviation="4" floodColor="#1E293B" floodOpacity="0.16" />
        </filter>
      </defs>

      {/* Pure Bright Executive White Base */}
      <rect x="0" y="0" width="1123" height="794" fill="#FFFFFF" />

      {/* Subtle Luxury Architectural Geometric Facets (matching reference's white embossed diamond sheen) */}
      <polygon points="565,-40 1070,465 565,970 60,465" fill={`url(#${facetGradId})`} />
      <polygon points="640,-80 1180,390 1180,-80" fill="#F1F4F9" fillOpacity="0.6" />
      <polygon points="940,340 1140,540 940,740 740,540" fill="#FFFFFF" fillOpacity="0.65" />
      <polygon points="545,35 965,455 545,875 125,455" fill="#FFFFFF" fillOpacity="0.35" />

      {/* ================================================================
       * ICONIC SWEEPING LAYERED LEFT CURVES (Cream -> Sand -> Gold -> Crimson)
       * Carefully sculpted so Top-Left white header stays wide & crisp
       * ==============================================================*/}
      {/* Layer 1: Soft Champagne Cream Outer Sweep */}
      <path
        d="M0 0 L248 0 C108 72 56 244 108 432 C158 602 274 712 418 794 L0 794 Z"
        fill={theme.waveCream}
      />

      {/* Layer 2: Warm Sand-Champagne / Uniform Pink Mid Curve */}
      <path
        d="M0 0 L198 0 C74 96 28 272 82 456 C132 618 250 722 396 794 L0 794 Z"
        fill={theme.waveSand}
        fillOpacity="0.82"
      />

      {/* Layer 3: Sweeping Metallic Brushed Gold Arc */}
      <path
        d="M0 245 C42 445 166 632 368 794 L306 794 C122 652 20 475 0 320 Z"
        fill={`url(#${goldWaveId})`}
      />
      {/* Specular Fine Gold Edge Accent */}
      <path
        d="M0 245 C42 445 166 632 368 794"
        fill="none"
        stroke={theme.goldBright}
        strokeWidth="2"
        strokeOpacity="0.85"
      />

      {/* Layer 4: Rich Crimson / Primary Sweeping Ribbon at Bottom-Left */}
      <path
        d="M0 492 C66 622 168 718 322 794 L0 794 Z"
        fill={`url(#${crimsonWaveId})`}
      />
      {/* Deep Velvet Inner Shadow Fold */}
      <path
        d="M0 578 C58 674 140 744 252 794 L0 794 Z"
        fill={`url(#${deepFoldId})`}
        fillOpacity="0.82"
      />
      {/* Subtle Light Rim on Crimson Curve */}
      <path
        d="M0 492 C66 622 168 718 322 794"
        fill="none"
        stroke={theme.goldBright}
        strokeWidth="1.5"
        strokeOpacity="0.55"
      />

      {/* ================================================================
       * FLOWING BOTTOM-RIGHT METALLIC GOLD-CHAMPAGNE RIBBON LINE
       * Gracefully frames bottom-right whitespace, clear of all text & signatures
       * ==============================================================*/}
      <g filter={`url(#${shadowId})`}>
        <path
          d="M792 794 C848 756 916 742 962 692 C1002 648 1004 584 1010 526 C1016 472 1062 448 1123 458"
          fill="none"
          stroke={`url(#${silkLineId})`}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M792 794 C848 756 916 742 962 692 C1002 648 1004 584 1010 526 C1016 472 1062 448 1123 458"
          fill="none"
          stroke="#FFF9EE"
          strokeWidth="1.7"
          strokeOpacity="0.72"
          strokeLinecap="round"
        />
      </g>

      {/* ================================================================
       * REFINED SILK RIBBON CORNER ACCENTS (Top-Left & Bottom-Right)
       * ==============================================================*/}
      {/* Top-Left Graceful Flowing Silk Ribbon Accent */}
      <g filter={`url(#${shadowId})`}>
        <path
          d="M-8 14 C46 58 118 76 172 44 C198 28 214 10 226 -4 L182 -4 C162 22 128 38 86 30 C48 22 18 4 -8 -8 Z"
          fill={`url(#${ribbonTopId})`}
        />
        <path
          d="M0 16 C52 54 118 68 168 38 C186 27 200 12 210 0"
          fill="none"
          stroke={theme.goldBright}
          strokeWidth="1.4"
          strokeOpacity="0.65"
        />
      </g>

      {/* Bottom-Right Matching Silk Ribbon Accent */}
      <g filter={`url(#${shadowId})`}>
        <path
          d="M934 798 C954 744 1004 708 1068 702 C1094 700 1114 702 1130 706 L1130 798 Z"
          fill={`url(#${ribbonBotId})`}
        />
        <path
          d="M956 798 C976 758 1020 728 1078 724 C1098 722 1116 725 1130 728 L1130 798 Z"
          fill={theme.primaryDeep}
          fillOpacity="0.45"
        />
        <path
          d="M934 796 C954 744 1004 708 1068 702 C1094 700 1114 702 1126 705"
          fill="none"
          stroke={theme.goldBright}
          strokeWidth="1.4"
          strokeOpacity="0.6"
        />
      </g>

      {/* Subtle Crisp Inner Print-Safe Framing Hairline (barely-there gold precision) */}
      <rect
        x="16"
        y="16"
        width="1091"
        height="762"
        fill="none"
        stroke={theme.gold}
        strokeWidth="0.9"
        strokeOpacity="0.28"
      />
    </svg>
  );
};

/* ============================================================================
 * TOP-RIGHT ORNATE GOLD & CRIMSON MEDALLION WITH TWIN SILK RIBBONS
 * (Matches the signature top-right medallion in the user's reference!)
 * ==========================================================================*/
const TopRightAwardMedallion: React.FC<{
  theme: CertTheme;
  mainText: string;
  subText: string;
  uidSuffix: string;
}> = ({ theme, mainText, subText, uidSuffix }) => {
  // 32 delicate scalloped points around the crimson rim
  const points = 32;
  const cx = 64;
  const cy = 58;
  const rOut = 48;
  const rIn = 43.5;
  const dParts: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const r = i % 2 === 0 ? rOut : rIn;
    dParts.push(`${i === 0 ? 'M' : 'L'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  const scallopPath = `${dParts.join(' ')} Z`;
  const goldDiscId = `trGold-${uidSuffix}`;
  const goldRimId = `trRim-${uidSuffix}`;
  const ribGradId = `trRib-${uidSuffix}`;
  const dropId = `trDrop-${uidSuffix}`;

  return (
    <svg
      width="104"
      height="136"
      viewBox="0 0 128 168"
      fill="none"
      className="select-none pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={goldDiscId} x1="18" y1="12" x2="108" y2="104">
          <stop offset="0%" stopColor="#FFF2B8" />
          <stop offset="30%" stopColor="#E6C36B" />
          <stop offset="65%" stopColor="#C49435" />
          <stop offset="100%" stopColor="#F1D584" />
        </linearGradient>
        <linearGradient id={goldRimId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF7D6" />
          <stop offset="50%" stopColor="#B88424" />
          <stop offset="100%" stopColor="#F5DC8B" />
        </linearGradient>
        <linearGradient id={ribGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.waveHighlight} />
          <stop offset="50%" stopColor={theme.primary} />
          <stop offset="100%" stopColor={theme.primaryDeep} />
        </linearGradient>
        <filter id={dropId} x="-15%" y="-10%" width="130%" height="125%">
          <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#1E293B" floodOpacity="0.22" />
        </filter>
      </defs>

      <g filter={`url(#${dropId})`}>
        {/* Left Twin Ribbon Tail */}
        <path d="M40 88 L18 156 L38 144 L51 161 L63 95 Z" fill={`url(#${ribGradId})`} />
        <path
          d="M42 90 L22 152 M59 95 L49 156"
          stroke={theme.goldBright}
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />

        {/* Right Twin Ribbon Tail */}
        <path d="M88 88 L110 156 L90 144 L77 161 L65 95 Z" fill={`url(#${ribGradId})`} />
        <path
          d="M86 90 L106 152 M69 95 L79 156"
          stroke={theme.goldBright}
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />

        {/* Scalloped Outer Rosette */}
        <path
          d={scallopPath}
          fill={theme.rosetteColor || theme.primary}
          stroke={theme.primaryDeep}
          strokeWidth="1"
        />

        {/* Embossed Metallic Gold Coin Disc */}
        <circle cx={cx} cy={cy} r="39.5" fill={`url(#${goldRimId})`} />
        <circle cx={cx} cy={cy} r="36.5" fill={`url(#${goldDiscId})`} stroke="#A17218" strokeWidth="1.1" />
        <circle
          cx={cx}
          cy={cy}
          r="32"
          fill="none"
          stroke="#FFF7D4"
          strokeWidth="0.9"
          strokeDasharray="2 2"
          strokeOpacity="0.85"
        />

        {/* Engraved Award Emblem Text inside Gold Coin */}
        <text
          x={cx}
          y="46"
          textAnchor="middle"
          fill={theme.primaryDeep}
          fontSize="7"
          fontWeight="800"
          letterSpacing="1.1"
          fontFamily="'Cinzel', 'Times New Roman', serif"
        >
          TIS AWARD
        </text>
        <text
          x={cx}
          y="65"
          textAnchor="middle"
          fill={theme.primary}
          fontSize="19"
          fontWeight="800"
          fontFamily="'Cinzel', 'Times New Roman', serif"
        >
          {mainText}
        </text>
        <text
          x={cx}
          y="78"
          textAnchor="middle"
          fill={theme.primaryDeep}
          fontSize="7.2"
          fontWeight="700"
          letterSpacing="0.8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          {subText}
        </text>
      </g>
    </svg>
  );
};

/* ============================================================================
 * BOTTOM-CENTER 3D CONICAL-SHEEN GOLD SEAL WITH MINI RIBBONS
 * (Matches the gleaming brushed-gold rosette between signatures in reference!)
 * ==========================================================================*/
const ConicalBottomGoldSeal: React.FC<{
  theme: CertTheme;
  uidSuffix: string;
}> = ({ theme, uidSuffix }) => {
  // 16 smooth scalloped lobes
  const cx = 46;
  const cy = 44;
  const lobes = 16;
  const dParts: string[] = [];
  for (let i = 0; i < lobes * 2; i += 1) {
    const a = (Math.PI * i) / lobes - Math.PI / 2;
    const r = i % 2 === 0 ? 37 : 33;
    dParts.push(`${i === 0 ? 'M' : 'L'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  const outerRosette = `${dParts.join(' ')} Z`;
  const sheenA = `csA-${uidSuffix}`;
  const sheenB = `csB-${uidSuffix}`;
  const dropId = `csDrop-${uidSuffix}`;

  return (
    <svg
      width="92"
      height="108"
      viewBox="0 0 92 108"
      fill="none"
      className="select-none pointer-events-none shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={sheenA} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#A6761E" />
          <stop offset="28%" stopColor="#FFF3B8" />
          <stop offset="52%" stopColor="#C89632" />
          <stop offset="76%" stopColor="#FCE79C" />
          <stop offset="100%" stopColor="#8F6012" />
        </linearGradient>
        <linearGradient id={sheenB} x1="85%" y1="10%" x2="15%" y2="90%">
          <stop offset="0%" stopColor="#FFF6C8" stopOpacity="0.7" />
          <stop offset="50%" stopColor="#A87419" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#FFF0AE" stopOpacity="0.7" />
        </linearGradient>
        <filter id={dropId} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1E293B" floodOpacity="0.2" />
        </filter>
      </defs>

      <g filter={`url(#${dropId})`}>
        {/* Mini Gold-Trimmed Ribbon Tails */}
        <path d="M35 72 L33 104 L46 96 L59 104 L57 72 Z" fill={theme.primary} />
        <path d="M40 73 L40 99 L46 95 L52 99 L52 73 Z" fill={theme.goldBright} fillOpacity="0.92" />

        {/* Wavy Outer Rosette */}
        <path
          d={outerRosette}
          fill={theme.rosetteColor || theme.primary}
          stroke={theme.primaryDeep}
          strokeWidth="0.9"
        />

        {/* Metallic Brushed-Gold Sunburst Disc */}
        <circle cx={cx} cy={cy} r="29" fill={`url(#${sheenA})`} stroke="#8F6012" strokeWidth="1.2" />
        <circle cx={cx} cy={cy} r="24" fill={`url(#${sheenB})`} />

        {/* Subtle Conical Sunburst Facet Wedges */}
        <g opacity="0.26">
          <path d={`M${cx} ${cy} L${cx - 10} ${cy - 24} L${cx + 8} ${cy - 24} Z`} fill="#FFFFFF" />
          <path d={`M${cx} ${cy} L${cx - 8} ${cy + 24} L${cx + 12} ${cy + 24} Z`} fill="#FFFFFF" />
          <path d={`M${cx} ${cy} L${cx - 24} ${cy - 8} L${cx - 24} ${cy + 10} Z`} fill="#6B4308" />
          <path d={`M${cx} ${cy} L${cx + 24} ${cy - 10} L${cx + 24} ${cy + 8} Z`} fill="#6B4308" />
        </g>

        <circle
          cx={cx}
          cy={cy}
          r="24.5"
          fill="none"
          stroke="#FFF8D6"
          strokeWidth="1.1"
          strokeOpacity="0.85"
        />
        <circle
          cx={cx}
          cy={cy}
          r="20.5"
          fill="none"
          stroke="#8F6012"
          strokeWidth="0.7"
          strokeOpacity="0.65"
        />
        <text
          x={cx}
          y="48"
          textAnchor="middle"
          fill="#5C3906"
          fontSize="11.5"
          fontWeight="800"
          letterSpacing="1.2"
          fontFamily="'Cinzel', 'Times New Roman', serif"
        >
          TIS
        </text>
      </g>
    </svg>
  );
};

/* ============================================================================
 * STYLE 2 (CLASSIC): ROYAL FRAMED BESPOKE VECTOR SVG CERTIFICATE BORDER
 * ==========================================================================*/
const LuxuryCertificateFrameSvg: React.FC<{
  theme: CertTheme;
  template: CertTemplate;
  uidSuffix: string;
}> = ({ theme, template, uidSuffix }) => {
  const goldGradId = `goldFoil-${uidSuffix}`;
  const royalGradId = `royalGrad-${uidSuffix}`;
  const patId = `lattice-${uidSuffix}`;
  const isEnglish = template === 'english';

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      viewBox="0 0 1123 794"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.goldDark} />
          <stop offset="28%" stopColor={theme.goldBright} />
          <stop offset="52%" stopColor={theme.gold} />
          <stop offset="76%" stopColor={theme.goldBright} />
          <stop offset="100%" stopColor={theme.goldDark} />
        </linearGradient>

        <linearGradient id={royalGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.primaryDeep} />
          <stop offset="50%" stopColor={theme.primary} />
          <stop offset="100%" stopColor={theme.primaryDeep} />
        </linearGradient>

        <pattern id={patId} width="16" height="16" patternUnits="userSpaceOnUse">
          <path
            d="M8 1L15 8L8 15L1 8Z"
            fill="none"
            stroke={theme.goldBright}
            strokeWidth="0.65"
            strokeOpacity="0.45"
          />
          <circle cx="8" cy="8" r="1.2" fill={theme.goldBright} fillOpacity="0.55" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="1123" height="794" fill={theme.paper} />

      <g opacity="0.055" transform="translate(561.5, 397)">
        <circle r="248" fill="none" stroke={theme.gold} strokeWidth="1.2" strokeDasharray="4 4" />
        <circle r="228" fill="none" stroke={theme.primary} strokeWidth="0.8" />
        <circle r="205" fill="none" stroke={theme.gold} strokeWidth="1" strokeDasharray="2 5" />
        {Array.from({ length: 36 }, (_, i) => (
          <line
            key={i}
            x1="0"
            y1="-155"
            x2="0"
            y2="-245"
            stroke={theme.gold}
            strokeWidth="0.8"
            transform={`rotate(${i * 10})`}
          />
        ))}
      </g>

      <rect x="14" y="14" width="1095" height="766" fill={`url(#${royalGradId})`} rx="4" />
      <rect x="14" y="14" width="1095" height="766" fill={`url(#${patId})`} rx="4" />
      <rect
        x="18"
        y="18"
        width="1087"
        height="758"
        fill="none"
        stroke={`url(#${goldGradId})`}
        strokeWidth="1.6"
        rx="2"
      />
      <rect
        x="34"
        y="34"
        width="1055"
        height="726"
        fill={theme.paper}
        stroke={`url(#${goldGradId})`}
        strokeWidth="3"
        rx="2"
      />
      <rect
        x="44"
        y="44"
        width="1035"
        height="706"
        fill="none"
        stroke={theme.gold}
        strokeWidth="1"
        strokeOpacity="0.85"
      />
      <rect
        x="48"
        y="48"
        width="1027"
        height="698"
        fill="none"
        stroke={theme.primary}
        strokeWidth="0.6"
        strokeOpacity="0.3"
      />

      {isEnglish && (
        <g>
          <path d="M34 34 L172 34 L34 172 Z" fill={theme.primary} fillOpacity="0.92" />
          <path d="M34 34 L148 34 L34 148 Z" fill={theme.accent} fillOpacity="0.35" />
          <path d="M34 176 L176 34" stroke={`url(#${goldGradId})`} strokeWidth="2.8" />
          <path d="M34 184 L184 34" stroke={theme.gold} strokeWidth="1" strokeOpacity="0.7" />
          <path d="M1089 760 L951 760 L1089 622 Z" fill={theme.primary} fillOpacity="0.92" />
          <path d="M1089 760 L975 760 L1089 646 Z" fill={theme.accent} fillOpacity="0.35" />
          <path d="M1089 618 L947 760" stroke={`url(#${goldGradId})`} strokeWidth="2.8" />
          <path d="M1089 610 L939 760" stroke={theme.gold} strokeWidth="1" strokeOpacity="0.7" />
        </g>
      )}

      {[
        { x: 44, y: 44, sx: 1, sy: 1 },
        { x: 1079, y: 44, sx: -1, sy: 1 },
        { x: 44, y: 750, sx: 1, sy: -1 },
        { x: 1079, y: 750, sx: -1, sy: -1 },
      ].map((c, i) => (
        <g key={i} transform={`translate(${c.x}, ${c.y}) scale(${c.sx}, ${c.sy})`}>
          <path
            d="M0 0 H72 C52 8 38 18 28 28 C18 38 8 52 0 72 Z"
            fill={isEnglish && (i === 0 || i === 3) ? theme.goldBright : theme.primary}
            fillOpacity={isEnglish && (i === 0 || i === 3) ? '0.22' : '0.92'}
          />
          <path
            d="M4 4 H64 C44 10 26 24 14 42 C9 50 6 57 4 64 Z"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth="1.8"
          />
          <path
            d="M10 10 C26 10 38 14 44 20 C34 20 22 26 18 38 C13 30 10 20 10 10 Z"
            fill={`url(#${goldGradId})`}
          />
          <path d="M18 18 L34 34" stroke={theme.goldBright} strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="36" cy="36" r="3" fill={theme.gold} />
          <circle cx="76" cy="4" r="2.8" fill={theme.gold} />
          <circle cx="4" cy="76" r="2.8" fill={theme.gold} />
          <path d="M84 4 H124" stroke={theme.gold} strokeWidth="1.3" strokeOpacity="0.7" />
          <path d="M4 84 V124" stroke={theme.gold} strokeWidth="1.3" strokeOpacity="0.7" />
        </g>
      ))}

      {[44, 750].map((yPos, idx) => (
        <g key={idx} transform={`translate(561.5, ${yPos})`}>
          <path d="M-48 0 H48" stroke={theme.paper} strokeWidth="4" />
          <path
            d="M-42 0 L-22 -5 L0 -8 L22 -5 L42 0 L22 5 L0 8 L-22 5 Z"
            fill={theme.primary}
            stroke={`url(#${goldGradId})`}
            strokeWidth="1.4"
          />
          <path d="M0 -5 L5 0 L0 5 L-5 0 Z" fill={theme.goldBright} />
          <circle cx="-20" cy="0" r="2" fill={theme.goldBright} />
          <circle cx="20" cy="0" r="2" fill={theme.goldBright} />
        </g>
      ))}
    </svg>
  );
};

const GoldenFlourishRule: React.FC<{ gold: string; accent: string; width?: number }> = ({
  gold,
  accent,
  width = 340,
}) => (
  <div className="flex justify-center my-1" aria-hidden="true">
    <svg width={width} height="18" viewBox="0 0 340 18" fill="none">
      <path d="M10 9 H138" stroke={gold} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M202 9 H330" stroke={gold} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M52 9 C62 4 74 4 82 9 C74 14 62 14 52 9 Z" fill={gold} fillOpacity="0.28" />
      <path d="M258 9 C266 4 278 4 288 9 C278 14 266 14 258 9 Z" fill={gold} fillOpacity="0.28" />
      <path d="M170 1.5 L178 9 L170 16.5 L162 9 Z" fill={accent} stroke={gold} strokeWidth="1.2" />
      <path d="M153 4.5 L158 9 L153 13.5 L148 9 Z" fill={gold} />
      <path d="M187 4.5 L192 9 L187 13.5 L182 9 Z" fill={gold} />
      <circle cx="139" cy="9" r="2" fill={gold} />
      <circle cx="201" cy="9" r="2" fill={gold} />
    </svg>
  </div>
);

const ScallopedGoldSeal: React.FC<{
  theme: CertTheme;
  topLabel: string;
  mainLabel: string;
  subLabel: string;
  uidSuffix: string;
}> = ({ theme, topLabel, mainLabel, subLabel, uidSuffix }) => {
  const points = 24;
  const cx = 62;
  const cy = 54;
  const rOuter = 44;
  const rInner = 38.5;
  const pathParts: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pathParts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  const sealPath = `${pathParts.join(' ')} Z`;
  const gradId = `sealGold-${uidSuffix}`;

  return (
    <div className="relative flex flex-col items-center justify-center shrink-0 select-none">
      <svg width="124" height="130" viewBox="0 0 124 130" fill="none">
        <defs>
          <linearGradient id={gradId} x1="14" y1="8" x2="108" y2="100">
            <stop offset="0%" stopColor="#FFF0B3" />
            <stop offset="32%" stopColor="#E6B33E" />
            <stop offset="68%" stopColor="#B87E14" />
            <stop offset="100%" stopColor="#F5D373" />
          </linearGradient>
        </defs>

        <path d="M40 84 L25 126 L42 117 L52 127 L58 89 Z" fill={theme.ribbonLeft} />
        <path d="M84 84 L99 126 L82 117 L72 127 L66 89 Z" fill={theme.ribbonRight} />
        <path d="M42 86 L32 119" stroke="#F8E29B" strokeWidth="1.2" opacity="0.7" />
        <path d="M82 86 L92 119" stroke="#F8E29B" strokeWidth="1.2" opacity="0.7" />

        <path d={sealPath} fill={`url(#${gradId})`} stroke="#8A5C0C" strokeWidth="1.3" />
        <circle
          cx={cx}
          cy={cy}
          r="34.5"
          fill="none"
          stroke="#FFF7D6"
          strokeWidth="1.4"
          strokeDasharray="2.5 2"
        />
        <circle cx={cx} cy={cy} r="30.5" fill={theme.primary} stroke="#F7D97E" strokeWidth="1.6" />
        <circle
          cx={cx}
          cy={cy}
          r="27"
          fill="none"
          stroke="#F7D97E"
          strokeWidth="0.7"
          strokeOpacity="0.65"
        />

        <text
          x={cx}
          y="40"
          textAnchor="middle"
          fill="#F9E08D"
          fontSize="5.8"
          fontWeight="700"
          letterSpacing="0.55"
          fontFamily="'Cinzel', 'Times New Roman', serif"
        >
          {topLabel}
        </text>
        <text
          x={cx}
          y="59.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="16.5"
          fontWeight="800"
          fontFamily="'Cinzel', 'Khmer OS Muol Light', serif"
        >
          {mainLabel}
        </text>
        <text
          x={cx}
          y="71.5"
          textAnchor="middle"
          fill="#F9E08D"
          fontSize="6"
          fontWeight="700"
          letterSpacing="0.45"
          fontFamily="'Plus Jakarta Sans', 'Khmer OS Siemreap', sans-serif"
        >
          {subLabel}
        </text>
      </svg>
    </div>
  );
};

/* ============================================================================
 * OFFICIAL ACCREDITATION LOCKUP: MoEYS CAMBODIA + OFFICIAL CAMBRIDGE LOGO
 * Uses unmodified official vector SVGs (original colors, shield, & wordmark)
 * ==========================================================================*/
const PartnerAccreditationLockup: React.FC<{
  showMoeys: boolean;
  showCambridge: boolean;
  compact?: boolean;
}> = ({ showMoeys, showCambridge, compact = false }) => {
  if (!showMoeys && !showCambridge) return null;

  return (
    <div className="inline-flex items-center gap-2.5 select-none pointer-events-none">
      {showMoeys && (
        <img
          src="/moeys-logo.svg"
          alt="Ministry of Education, Youth and Sport Cambodia"
          className={compact ? 'h-[48px] w-auto object-contain shrink-0' : 'h-[56px] w-auto object-contain shrink-0'}
        />
      )}
      {showCambridge && (
        <div className="flex flex-col items-start text-left">
          <img
            src="/cambridge-logo.svg"
            alt="Cambridge"
            className={compact ? 'h-[22px] w-auto object-contain shrink-0' : 'h-[26px] w-auto object-contain shrink-0'}
          />
          <div
            className={
              compact
                ? 'font-sans font-semibold text-[#1D1E1C] text-[11px] leading-tight mt-[3px] whitespace-nowrap'
                : 'font-sans font-semibold text-[#1D1E1C] text-[13px] leading-tight mt-[4px] whitespace-nowrap'
            }
          >
            English Educational
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * SINGLE A4 LANDSCAPE CERTIFICATE PAGE — STYLE 1: MODERN SWEEPING WAVE (DEFAULT)
 * ==========================================================================*/
const ModernWaveCertificatePage: React.FC<{
  sheet: GradeSheet;
  result: ComputedStudentResult;
  indexInBatch: number;
  template: CertTemplate;
  theme: CertTheme;
  preset: AwardPreset;
  showStats: boolean;
  showKingdomHeader: boolean;
  showMoeysLogo: boolean;
  showCambridgeLogo: boolean;
  customKhNote: string;
  customEnNote: string;
  principalDisplay: string;
  teacherDisplay: string;
  serialPrefix: string;
  issueDateEn: string;
}> = ({
  sheet,
  result,
  indexInBatch,
  template,
  theme,
  preset,
  showStats,
  showKingdomHeader,
  showMoeysLogo,
  showCambridgeLogo,
  customKhNote,
  customEnNote,
  principalDisplay,
  teacherDisplay,
  serialPrefix,
  issueDateEn,
}) => {
  const st = result.student;
  const studentName = st.name || 'Student Name';
  const nameIsKhmer = hasKhmerChars(studentName);

  const schoolParts = sheet.schoolName.split(' - ');
  const schoolNameKh = schoolParts[0]?.trim() || 'សាលាអន្តរជាតិ ធានស៊ីន';
  const schoolNameEn = schoolParts[1]?.trim() || 'TIAN XIN INTERNATIONAL SCHOOL';

  const khCitation = customKhNote.trim() || preset.buildKhCitation(sheet, result, showStats);
  const enCitation = customEnNote.trim() || preset.buildEnCitation(sheet, result, showStats);

  const serialCode = `${serialPrefix}-${String(indexInBatch + 1).padStart(3, '0')}`;
  const uidSuffix = `mw-${st.id}-${indexInBatch}-${template}`;

  const medallionMain =
    showStats && result.rank !== null
      ? `#${result.rank}`
      : result.grade !== '—'
        ? result.grade
        : '★';
  const medallionSub =
    showStats && result.grade !== '—' ? `GRADE ${result.grade}` : String(sheet.year);

  const hasPartnerLogos = showMoeysLogo || showCambridgeLogo;
  const isKhmerMottoLayout = template !== 'english' && showKingdomHeader;

  return (
    <div className="certificate-page print-page relative mx-auto w-[1123px] h-[794px] overflow-hidden bg-white">
      {/* Sweeping Left Wave + Embossed White Geometric Facets + Flowing Gold Silk Line */}
      <ModernWaveBackgroundSvg theme={theme} uidSuffix={uidSuffix} />

      {/* Ultra-Subtle TIS Logo Watermark centered in optical white area */}
      <img
        src="/tis-logo.png"
        alt=""
        aria-hidden="true"
        className="absolute left-[55%] top-[50%] -translate-x-1/2 -translate-y-1/2 w-[310px] h-[310px] object-contain opacity-[0.038] pointer-events-none select-none"
      />

      {/* Discrete Official Serial Number (Top-Right clean margin above medallion) */}
      <div className="absolute top-[22px] right-[34px] z-20 text-[10px] font-semibold tracking-wider text-slate-400 tabular-nums">
        No. {serialCode}
      </div>

      {/* Partner Accreditation Lockup (MoEYS + Cambridge English Educational Partner) */}
      {hasPartnerLogos && !isKhmerMottoLayout && (
        <div className="absolute top-[46px] left-[192px] z-20">
          <PartnerAccreditationLockup
            showMoeys={showMoeysLogo}
            showCambridge={showCambridgeLogo}
          />
        </div>
      )}

      {hasPartnerLogos && isKhmerMottoLayout && (
        <div className="absolute top-[46px] right-[44px] z-20">
          <PartnerAccreditationLockup
            showMoeys={showMoeysLogo}
            showCambridge={showCambridgeLogo}
            compact
          />
        </div>
      )}

      {/* Signature Top-Right Ornate Gold & Crimson Award Medallion */}
      <div
        className={
          hasPartnerLogos && isKhmerMottoLayout
            ? 'absolute top-[118px] right-[62px] z-20 scale-[0.86] origin-top-right'
            : 'absolute top-[44px] right-[44px] z-20'
        }
      >
        <TopRightAwardMedallion
          theme={theme}
          mainText={medallionMain}
          subText={medallionSub}
          uidSuffix={uidSuffix}
        />
      </div>

      {/* Official Top-Left TIS School Crest Block (Authentic Cambodian School Standard for Khmer & Bilingual with National Motto) */}
      {isKhmerMottoLayout && (
        <div className="absolute top-[36px] left-[162px] z-20 w-[212px] flex flex-col items-center text-center">
          <img
            src="/tis-logo.png"
            alt="TIS Logo"
            className="w-[96px] h-[96px] object-contain"
          />
          <div
            className="font-moul text-[13.5px] leading-snug mt-1"
            style={{ color: theme.primary }}
          >
            {schoolNameKh}
          </div>
          <div
            className="font-cert-display text-[8.5px] font-bold tracking-[0.11em] uppercase mt-0.5 leading-tight"
            style={{ color: theme.goldDark }}
          >
            {schoolNameEn}
          </div>
          <div className="text-[8.5px] font-semibold text-slate-500 leading-tight mt-0.5">
            天心国际学校
          </div>
        </div>
      )}

      {/* Optical-Centered Safe Content Column (aligned cleanly to the white canvas axis!) */}
      <div className="relative z-10 w-full h-full pl-[148px] pr-[92px] pt-[34px] pb-[42px] flex flex-col justify-between">
        {/* ================================================================
         * TOP HEADER: 100% SYMMETRIC OFFICIAL SCHOOL STANDARD
         * - Khmer/Bilingual + National Motto: 3-Zone Cambodian Official Header
         * - English (or No Motto): Large Centered Stacked TIS Crest
         * ==============================================================*/}
        <div className="text-center">
          {template !== 'english' && showKingdomHeader ? (
            <div className="pt-2 flex flex-col items-center">
              <div className="font-moul text-[18px] leading-snug" style={{ color: '#1E1B18' }}>
                ព្រះរាជាណាចក្រកម្ពុជា
              </div>
              <div className="font-moul text-[15.5px] leading-snug" style={{ color: '#1E1B18' }}>
                ជាតិ សាសនា ព្រះមហាក្សត្រ
              </div>
              {/* Traditional Khmer Ornamental Golden Divider */}
              <div className="flex items-center justify-center gap-2 mt-1.5" aria-hidden="true">
                <span className="h-[1.2px] w-14" style={{ backgroundColor: theme.gold }} />
                <svg width="26" height="10" viewBox="0 0 26 10" fill="none">
                  <path d="M13 0.5 L18 5 L13 9.5 L8 5 Z" fill={theme.primary} stroke={theme.gold} strokeWidth="0.9" />
                  <circle cx="3" cy="5" r="1.6" fill={theme.gold} />
                  <circle cx="23" cy="5" r="1.6" fill={theme.gold} />
                </svg>
                <span className="h-[1.2px] w-14" style={{ backgroundColor: theme.gold }} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <img
                src="/tis-logo.png"
                alt="TIS Logo"
                className="w-[106px] h-[106px] object-contain"
              />
              {template === 'english' ? (
                <>
                  <div
                    className="font-cert-display text-[20px] font-extrabold tracking-[0.18em] uppercase mt-1.5 leading-tight"
                    style={{ color: '#1A1A1A' }}
                  >
                    {schoolNameEn}
                  </div>
                  <div
                    className="inline-flex items-center justify-center gap-2.5 mt-1"
                    style={{ color: theme.goldDark }}
                  >
                    <span className="font-moul text-[16.5px] leading-snug">{schoolNameKh}</span>
                    <span className="text-[13px] opacity-75">•</span>
                    <span className="font-sans text-[15.5px] font-bold tracking-[0.12em] leading-snug">
                      天心国际学校
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div
                    className="font-moul text-[18px] mt-1 leading-snug"
                    style={{ color: theme.primary }}
                  >
                    {schoolNameKh}
                  </div>
                  <div
                    className="font-cert-display text-[11px] font-bold tracking-[0.16em] uppercase"
                    style={{ color: theme.goldDark }}
                  >
                    {schoolNameEn} • 天心国际学校
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ================================================================
         * HERO CENTER: GRAND TITLE + SUBTITLE + SCRIPT STUDENT NAME + CITATION
         * ==============================================================*/}
        <div className="text-center my-auto px-4">
          {template === 'khmer' && (
            <>
              <h1
                className="font-moul text-[50px] leading-snug"
                style={{ color: theme.primary }}
              >
                {preset.khTitle}
              </h1>
              <div className="font-official-bold text-[15.5px] text-slate-900 -mt-1">
                {preset.khBadge} • ថ្នាក់ {sheet.gradeLevel}
                {showStats && result.rank !== null
                  ? ` • ចំណាត់ថ្នាក់លេខ ${toKhmerDigits(result.rank)}`
                  : ''}
              </div>
              <p className="font-official text-[15px] text-slate-700 mt-2.5">
                នាយកសាលាអន្តរជាតិ ធានស៊ីន សូមប្រគល់ប័ណ្ណសរសើរនេះជូនសិស្ស
              </p>
            </>
          )}

          {template === 'english' && (
            <>
              <h1
                className="font-cert-display text-[54px] font-bold tracking-[0.11em] leading-none"
                style={{ color: theme.primary }}
              >
                {preset.enTitle}
              </h1>
              <div className="font-cert-serif italic font-semibold text-[27px] text-slate-900 mt-1.5 leading-tight">
                {preset.enSubtitleTitle}
              </div>
              <p className="font-cert-body text-[19.5px] font-semibold text-slate-800 mt-3">
                This certificate is proudly presented to
              </p>
            </>
          )}

          {template === 'bilingual' && (
            <>
              <h1
                className="font-moul text-[42px] leading-snug"
                style={{ color: theme.primary }}
              >
                {preset.khTitle}
              </h1>
              <div className="font-cert-serif italic font-semibold text-[21.5px] text-slate-900 -mt-1.5">
                Certificate {preset.enSubtitleTitle}
              </div>
              <p className="font-official text-[13.5px] text-slate-700 mt-2">
                សូមប្រគល់ជូនសិស្ស •{' '}
                <span className="font-cert-body italic text-[16.5px]">
                  This certificate is proudly presented to
                </span>
              </p>
            </>
          )}

          {/* CALLIGRAPHY SCRIPT STUDENT NAME + CRISP METALLIC GOLD RULE */}
          <div className="mt-2 mb-3 flex flex-col items-center">
            <div
              className={
                nameIsKhmer
                  ? 'font-moul text-[42px] leading-snug px-8'
                  : 'font-cert-script text-[66px] leading-[1.12] px-8 tracking-wide'
              }
              style={{ color: theme.studentNameColor || theme.primary }}
            >
              {studentName}
            </div>
            <div
              className="w-[540px] max-w-full h-[1.8px] mt-1"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${theme.gold} 18%, ${theme.goldBright} 50%, ${theme.gold} 82%, transparent 100%)`,
              }}
            />
          </div>

          {/* CITATION PARAGRAPH */}
          {template === 'khmer' && (
            <p className="font-official text-[15.5px] leading-[1.9] text-slate-800 max-w-[660px] mx-auto">
              {khCitation}
            </p>
          )}

          {template === 'english' && (
            <>
              <p className="font-cert-body italic font-semibold text-[18.5px] leading-[1.55] text-slate-800 max-w-[620px] mx-auto">
                {enCitation}
              </p>
              {showStats && (
                <div
                  className="mt-2.5 text-[11px] font-bold tracking-[0.16em] uppercase"
                  style={{ color: theme.goldDark }}
                >
                  CLASS: {sheet.gradeLevel}
                  {result.rank !== null && `   ✦   RANK: ${toEnglishOrdinal(result.rank).toUpperCase()} PLACE`}
                  {result.average !== null && `   ✦   AVERAGE: ${formatAvg(result.average)}`}
                  {result.grade !== '—' && `   ✦   GRADE: ${result.grade}`}
                </div>
              )}
            </>
          )}

          {template === 'bilingual' && (
            <div className="max-w-[690px] mx-auto space-y-1">
              <p className="font-official text-[14.5px] leading-[1.8] text-slate-900">
                {khCitation}
              </p>
              <p className="font-cert-body italic font-semibold text-[16px] leading-[1.45] text-slate-700">
                {enCitation}
              </p>
            </div>
          )}
        </div>

        {/* ================================================================
         * BOTTOM SIGNATURE ROW WITH CENTER 3D CONICAL GOLD SEAL
         * Centered tightly in clean white space (zero overlap with side curves)
         * ==============================================================*/}
        <div className="w-full max-w-[650px] mx-auto grid grid-cols-[1fr_auto_1fr] items-end gap-6 pt-1">
          {/* Left Signature: School Principal */}
          <div className="text-center pb-2">
            {template === 'english' ? (
              <>
                <div className="text-[11.5px] font-medium text-slate-500 mb-7">
                  Date: {issueDateEn}
                </div>
                <div className="w-48 mx-auto pt-1.5 border-t-[1.6px] border-slate-900">
                  <div className="font-cert-display text-[12.5px] font-bold tracking-[0.12em] uppercase text-slate-900">
                    {principalDisplay || 'SCHOOL PRINCIPAL'}
                  </div>
                  <div className="font-cert-body text-[13px] font-semibold text-slate-600 -mt-0.5">
                    {principalDisplay ? 'School Principal' : 'Tian Xin International School'}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="font-official text-[11.5px] text-slate-700">បានឃើញ និងឯកភាព</div>
                <div className="font-moul text-[13.5px]" style={{ color: theme.primary }}>
                  {sheet.printConfig.principalTitle || 'នាយកសាលា'}
                </div>
                {template === 'bilingual' && (
                  <div className="font-cert-display text-[9.5px] font-bold tracking-widest uppercase text-slate-500">
                    School Principal
                  </div>
                )}
                <div className="h-9" />
                <div className="w-44 mx-auto pt-1 border-t-[1.5px] border-slate-800 text-[12px] font-official-bold text-slate-900">
                  {principalDisplay || 'ហត្ថលេខា និងត្រា'}
                </div>
              </>
            )}
          </div>

          {/* Center 3D Conical-Sheen Gold Seal */}
          <div className="flex justify-center">
            <ConicalBottomGoldSeal theme={theme} uidSuffix={uidSuffix} />
          </div>

          {/* Right Signature: Homeroom Teacher */}
          <div className="text-center pb-2">
            {template === 'english' ? (
              <>
                <div className="text-[11.5px] font-medium text-slate-500 mb-7">
                  Class: {sheet.gradeLevel}
                </div>
                <div className="w-48 mx-auto pt-1.5 border-t-[1.6px] border-slate-900">
                  <div className="font-cert-display text-[12.5px] font-bold tracking-[0.12em] uppercase text-slate-900">
                    {teacherDisplay || 'HOMEROOM TEACHER'}
                  </div>
                  <div className="font-cert-body text-[13px] font-semibold text-slate-600 -mt-0.5">
                    {teacherDisplay ? 'Homeroom Teacher' : 'Tian Xin International School'}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="font-official text-[10.5px] text-slate-700">
                  {sheet.printConfig.lunarDateText}
                </div>
                <div className="font-official text-[10.5px] text-slate-700">
                  {sheet.printConfig.locationPrefix} ខែ {sheet.printConfig.signatureMonth} ឆ្នាំ{' '}
                  {sheet.printConfig.signatureYear}
                </div>
                <div className="font-moul text-[13px] mt-0.5" style={{ color: theme.primary }}>
                  {sheet.printConfig.teacherTitle || 'គ្រូបន្ទុកថ្នាក់'}
                </div>
                {template === 'bilingual' && (
                  <div className="font-cert-display text-[9.5px] font-bold tracking-widest uppercase text-slate-500">
                    Homeroom Teacher
                  </div>
                )}
                <div className="h-7" />
                <div className="w-44 mx-auto pt-1 border-t-[1.5px] border-slate-800 text-[12px] font-official-bold text-slate-900">
                  {teacherDisplay || 'ហត្ថលេខា'}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * SINGLE A4 LANDSCAPE CERTIFICATE PAGE — STYLE 2: ROYAL FRAMED CLASSIC
 * ==========================================================================*/
const RoyalFramedCertificatePage: React.FC<{
  sheet: GradeSheet;
  result: ComputedStudentResult;
  indexInBatch: number;
  template: CertTemplate;
  theme: CertTheme;
  preset: AwardPreset;
  showStats: boolean;
  showKingdomHeader: boolean;
  showMoeysLogo: boolean;
  showCambridgeLogo: boolean;
  customKhNote: string;
  customEnNote: string;
  principalDisplay: string;
  teacherDisplay: string;
  serialPrefix: string;
  issueDateEn: string;
}> = ({
  sheet,
  result,
  indexInBatch,
  template,
  theme,
  preset,
  showStats,
  showKingdomHeader,
  showMoeysLogo,
  showCambridgeLogo,
  customKhNote,
  customEnNote,
  principalDisplay,
  teacherDisplay,
  serialPrefix,
  issueDateEn,
}) => {
  const st = result.student;
  const studentName = st.name || 'Student Name';
  const nameIsKhmer = hasKhmerChars(studentName);
  const schoolParts = sheet.schoolName.split(' - ');
  const schoolNameKh = schoolParts[0]?.trim() || 'សាលាអន្តរជាតិ ធានស៊ីន';
  const schoolNameEn = schoolParts[1]?.trim() || 'TIAN XIN INTERNATIONAL SCHOOL';

  const khCitation = customKhNote.trim() || preset.buildKhCitation(sheet, result, showStats);
  const enCitation = customEnNote.trim() || preset.buildEnCitation(sheet, result, showStats);

  const serialCode = `${serialPrefix}-${String(indexInBatch + 1).padStart(3, '0')}`;
  const uidSuffix = `rf-${st.id}-${indexInBatch}-${template}`;

  const sealMain =
    showStats && result.rank !== null
      ? `#${result.rank}`
      : result.grade !== '—'
        ? result.grade
        : '★';
  const sealTop = showStats && result.rank !== null ? 'TOP RANK' : 'HONOR';
  const sealSub = showStats && result.grade !== '—' ? `GRADE ${result.grade}` : 'TIS AWARD';

  return (
    <div className="certificate-page print-page relative mx-auto w-[1123px] h-[794px] overflow-hidden">
      <LuxuryCertificateFrameSvg theme={theme} template={template} uidSuffix={uidSuffix} />

      <img
        src="/tis-logo.png"
        alt=""
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] object-contain opacity-[0.045] pointer-events-none select-none"
      />

      <div className="relative z-10 w-full h-full px-[86px] py-[62px] flex flex-col justify-between">
        <div className="absolute top-[54px] right-[132px] text-[10px] font-semibold tracking-wider text-slate-400 tabular-nums">
          No. {serialCode}
        </div>

        {(showMoeysLogo || showCambridgeLogo) && (
          <div className="absolute top-[78px] right-[92px] z-20">
            <PartnerAccreditationLockup
              showMoeys={showMoeysLogo}
              showCambridge={showCambridgeLogo}
              compact
            />
          </div>
        )}

        <div className="text-center">
          {template !== 'english' && showKingdomHeader ? (
            <div className="relative pt-1">
              {/* Top-Left Official TIS Crest (Authentic Cambodian Standard) */}
              <div className="absolute -top-1 left-2 w-[210px] flex flex-col items-center text-center">
                <img
                  src="/tis-logo.png"
                  alt="TIS Logo"
                  className="w-[90px] h-[90px] object-contain"
                />
                <div
                  className="font-moul text-[13px] leading-snug mt-0.5"
                  style={{ color: theme.primary }}
                >
                  {schoolNameKh}
                </div>
                <div
                  className="font-cert-display text-[8px] font-bold tracking-[0.1em] uppercase"
                  style={{ color: theme.goldDark }}
                >
                  {schoolNameEn}
                </div>
              </div>

              {/* Dead-Center Proper 2-Line Cambodian National Motto */}
              <div className="flex flex-col items-center">
                <div className="font-moul text-[18px]" style={{ color: theme.primary }}>
                  ព្រះរាជាណាចក្រកម្ពុជា
                </div>
                <div className="font-moul text-[15.5px] -mt-0.5" style={{ color: theme.primary }}>
                  ជាតិ សាសនា ព្រះមហាក្សត្រ
                </div>
                <GoldenFlourishRule gold={theme.gold} accent={theme.primary} width={220} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div
                className="p-1 rounded-full bg-white shadow-xs"
                style={{ border: `1.5px solid ${theme.gold}` }}
              >
                <img
                  src="/tis-logo.png"
                  alt="TIS Logo"
                  className="w-[98px] h-[98px] object-contain rounded-full"
                />
              </div>
              {template === 'english' ? (
                <>
                  <div
                    className="font-cert-display text-[19px] font-extrabold tracking-[0.2em] uppercase mt-1.5"
                    style={{ color: theme.primary }}
                  >
                    {schoolNameEn}
                  </div>
                  <div
                    className="inline-flex items-center justify-center gap-2.5 mt-0.5"
                    style={{ color: theme.goldDark }}
                  >
                    <span className="font-moul text-[16px] leading-snug">{schoolNameKh}</span>
                    <span className="text-[13px] opacity-75">•</span>
                    <span className="font-sans text-[15px] font-bold tracking-[0.12em] leading-snug">
                      天心国际学校
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="font-moul text-[18px] mt-1" style={{ color: theme.primary }}>
                    {schoolNameKh}
                  </div>
                  <div
                    className="font-cert-display text-[11.5px] font-bold tracking-[0.16em] uppercase"
                    style={{ color: theme.gold }}
                  >
                    {schoolNameEn} • 天心国际学校
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="text-center my-auto px-4">
          {template === 'khmer' && (
            <>
              <h1 className="font-moul text-[42px] leading-snug" style={{ color: theme.accent }}>
                {preset.khTitle}
              </h1>
              <GoldenFlourishRule gold={theme.gold} accent={theme.primary} width={340} />
              <div className="mt-1">
                <span
                  className="inline-block px-5 py-0.5 rounded-full font-official-bold text-[12.5px]"
                  style={{
                    backgroundColor: theme.pillBg,
                    color: theme.primary,
                    border: `1px solid ${theme.gold}`,
                  }}
                >
                  ★ {preset.khBadge} • ថ្នាក់ {sheet.gradeLevel}
                  {showStats && result.rank !== null
                    ? ` • ចំណាត់ថ្នាក់លេខ ${toKhmerDigits(result.rank)}`
                    : ''}{' '}
                  ★
                </span>
              </div>
              <p className="font-official text-[14.5px] text-slate-700 mt-2">
                នាយកសាលាអន្តរជាតិ ធានស៊ីន សូមប្រគល់ប័ណ្ណសរសើរនេះជូនសិស្ស
              </p>
            </>
          )}

          {template === 'english' && (
            <>
              <h1
                className="font-cert-display text-[46px] font-extrabold tracking-[0.16em] leading-none"
                style={{ color: theme.primary }}
              >
                {preset.enTitle}
              </h1>
              <div className="mt-2 flex items-center justify-center gap-3">
                <span className="h-[1.5px] w-16" style={{ backgroundColor: theme.gold }} />
                <span
                  className="inline-block px-6 py-1 rounded-full font-cert-display text-[13.5px] font-bold tracking-[0.24em] uppercase text-white shadow-2xs"
                  style={{
                    background: `linear-gradient(90deg, ${theme.primary}, ${theme.accent}, ${theme.primary})`,
                    border: `1px solid ${theme.goldBright}`,
                  }}
                >
                  {preset.enSubtitle}
                </span>
                <span className="h-[1.5px] w-16" style={{ backgroundColor: theme.gold }} />
              </div>
              <p className="font-cert-serif italic text-[15.5px] text-slate-600 mt-2.5">
                This certificate is proudly presented to
              </p>
            </>
          )}

          {template === 'bilingual' && (
            <>
              <h1 className="font-moul text-[33px] leading-snug" style={{ color: theme.accent }}>
                {preset.khTitle}
              </h1>
              <div className="flex items-center justify-center gap-3 -mt-0.5">
                <span className="h-[1.5px] w-16" style={{ backgroundColor: theme.gold }} />
                <span
                  className="inline-block px-5 py-0.5 rounded-full font-cert-display text-[12.5px] font-bold tracking-[0.2em] uppercase text-white"
                  style={{
                    background: `linear-gradient(90deg, ${theme.primary}, ${theme.accent}, ${theme.primary})`,
                    border: `1px solid ${theme.goldBright}`,
                  }}
                >
                  {preset.enTitle} {preset.enSubtitle}
                </span>
                <span className="h-[1.5px] w-16" style={{ backgroundColor: theme.gold }} />
              </div>
              <p className="font-official text-[13px] text-slate-600 mt-2">
                សូមប្រគល់ជូនសិស្ស •{' '}
                <span className="font-cert-serif italic">Proudly Presented to</span>
              </p>
            </>
          )}

          <div className="my-2 flex flex-col items-center">
            <div
              className={
                nameIsKhmer
                  ? 'font-moul text-[38px] leading-snug px-12 pb-1'
                  : 'font-cert-script text-[58px] leading-[1.12] px-12 pb-1'
              }
              style={{
                color: theme.studentNameColor || theme.primary,
                borderBottom: `2px solid ${theme.gold}`,
              }}
            >
              {studentName}
            </div>
            <div className="h-[1px] w-48 mt-[3px]" style={{ backgroundColor: `${theme.gold}88` }} />
          </div>

          {template === 'khmer' && (
            <p className="font-official text-[15px] leading-[1.9] text-slate-800 max-w-[760px] mx-auto mt-1.5">
              {khCitation}
            </p>
          )}

          {template === 'english' && (
            <>
              <p className="font-cert-serif text-[15.5px] leading-[1.7] text-slate-800 max-w-[740px] mx-auto mt-1.5">
                {enCitation}
              </p>
              {showStats && (
                <div className="mt-2.5 flex justify-center">
                  <div
                    className="inline-flex items-center gap-4 px-5 py-1 rounded-full text-[11.5px] font-bold tracking-wide"
                    style={{
                      backgroundColor: theme.pillBg,
                      color: theme.primary,
                      border: `1px solid ${theme.gold}`,
                    }}
                  >
                    <span>CLASS: {sheet.gradeLevel}</span>
                    {result.rank !== null && (
                      <>
                        <span style={{ color: theme.gold }}>✦</span>
                        <span>RANK: {toEnglishOrdinal(result.rank).toUpperCase()} PLACE</span>
                      </>
                    )}
                    {result.average !== null && (
                      <>
                        <span style={{ color: theme.gold }}>✦</span>
                        <span>AVERAGE: {formatAvg(result.average)}</span>
                      </>
                    )}
                    {result.grade !== '—' && (
                      <>
                        <span style={{ color: theme.gold }}>✦</span>
                        <span>GRADE: {result.grade}</span>
                      </>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {template === 'bilingual' && (
            <div className="max-w-[820px] mx-auto mt-1.5 space-y-0.5">
              <p className="font-official text-[14px] leading-[1.8] text-slate-900">{khCitation}</p>
              <p className="font-cert-serif italic text-[13.5px] leading-[1.55] text-slate-600">
                {enCitation}
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 items-end gap-6 pt-1">
          <div className="text-center pb-1">
            {template === 'english' ? (
              <>
                <div className="text-[12px] font-semibold text-slate-600 mb-9">
                  Date: {issueDateEn}
                </div>
                <div
                  className="w-52 mx-auto pt-1.5"
                  style={{ borderTop: `1.4px solid ${theme.primary}` }}
                >
                  <div
                    className="font-cert-display text-[12px] font-bold tracking-wider uppercase"
                    style={{ color: theme.primary }}
                  >
                    {principalDisplay || 'School Principal'}
                  </div>
                  {principalDisplay && (
                    <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      School Principal
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="font-official text-[12px] text-slate-700">បានឃើញ និងឯកភាព</div>
                <div className="font-moul text-[13.5px] mt-0.5" style={{ color: theme.primary }}>
                  {sheet.printConfig.principalTitle || 'នាយកសាលា'}
                </div>
                {template === 'bilingual' && (
                  <div className="font-cert-display text-[9.5px] font-bold tracking-widest uppercase text-slate-500">
                    School Principal
                  </div>
                )}
                <div className="h-11" />
                <div
                  className="w-48 mx-auto pt-1 text-[11.5px] font-official-bold text-slate-800"
                  style={{ borderTop: `1px dotted ${theme.gold}` }}
                >
                  {principalDisplay || 'ហត្ថលេខា និងត្រា'}
                </div>
              </>
            )}
          </div>

          <div className="flex justify-center">
            <ScallopedGoldSeal
              theme={theme}
              topLabel={sealTop}
              mainLabel={sealMain}
              subLabel={sealSub}
              uidSuffix={uidSuffix}
            />
          </div>

          <div className="text-center pb-1">
            {template === 'english' ? (
              <>
                <div className="text-[12px] font-semibold text-slate-600 mb-9">
                  Class: {sheet.gradeLevel}
                </div>
                <div
                  className="w-52 mx-auto pt-1.5"
                  style={{ borderTop: `1.4px solid ${theme.primary}` }}
                >
                  <div
                    className="font-cert-display text-[12px] font-bold tracking-wider uppercase"
                    style={{ color: theme.primary }}
                  >
                    {teacherDisplay || 'Homeroom Teacher'}
                  </div>
                  {teacherDisplay && (
                    <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      Homeroom Teacher
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="font-official text-[11px] text-slate-700">
                  {sheet.printConfig.lunarDateText}
                </div>
                <div className="font-official text-[11px] text-slate-700">
                  {sheet.printConfig.locationPrefix} ខែ {sheet.printConfig.signatureMonth} ឆ្នាំ{' '}
                  {sheet.printConfig.signatureYear}
                </div>
                <div className="font-moul text-[13.5px] mt-0.5" style={{ color: theme.primary }}>
                  {sheet.printConfig.teacherTitle || 'គ្រូបន្ទុកថ្នាក់'}
                </div>
                {template === 'bilingual' && (
                  <div className="font-cert-display text-[9.5px] font-bold tracking-widest uppercase text-slate-500">
                    Homeroom Teacher
                  </div>
                )}
                <div className="h-8" />
                <div
                  className="w-48 mx-auto pt-1 text-[11.5px] font-official-bold text-slate-800"
                  style={{ borderTop: `1px dotted ${theme.gold}` }}
                >
                  {teacherDisplay || 'ហត្ថលេខា'}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const CertificateView: React.FC<CertificateViewProps> = ({
  sheet,
  rows,
  selectedStudentId,
  onSelectStudentId,
}) => {
  const [certStyle, setCertStyle] = useState<CertStyle>(() => {
    const s = new URLSearchParams(window.location.search).get('certStyle');
    if (s === 'modern-wave' || s === 'royal-frame') return s;
    return 'modern-wave';
  });
  const [template, setTemplate] = useState<CertTemplate>(() => {
    const t = new URLSearchParams(window.location.search).get('certTemplate');
    if (t === 'khmer' || t === 'english' || t === 'bilingual') return t;
    return 'english';
  });
  const [themeKey, setThemeKey] = useState<CertThemeKey>(() => {
    const th = new URLSearchParams(window.location.search).get('certTheme');
    if (
      th === 'tis-uniform' ||
      th === 'crimson-gold' ||
      th === 'tis-royal' ||
      th === 'imperial-navy' ||
      th === 'emerald-gold'
    ) {
      return th;
    }
    return 'tis-uniform';
  });
  const [presetKey, setPresetKey] = useState<AwardPresetKey>('monthly-honor');
  const [scope, setScope] = useState<SelectionScope>('top3');
  const [showStats, setShowStats] = useState(true);
  const [showKingdomHeader, setShowKingdomHeader] = useState(true);
  const [showMoeysLogo, setShowMoeysLogo] = useState(true);
  const [showCambridgeLogo, setShowCambridgeLogo] = useState(true);
  const [customKhNote, setCustomKhNote] = useState('');
  const [customEnNote, setCustomEnNote] = useState('');
  const [principalDisplay, setPrincipalDisplay] = useState(sheet.printConfig.principalName || '');
  const [teacherDisplay, setTeacherDisplay] = useState(sheet.printConfig.teacherName || '');
  const [serialPrefix, setSerialPrefix] = useState(`TIS-${sheet.year}`);
  const [issueDateEn, setIssueDateEn] = useState(
    `${KHMER_TO_ENGLISH_MONTH[sheet.month] || sheet.month} ${sheet.year}`
  );

  const rankedRows = useMemo(
    () =>
      [...rows].sort((a, b) => {
        if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
        if (a.rank !== null) return -1;
        if (b.rank !== null) return 1;
        return a.student.studentNo - b.student.studentNo;
      }),
    [rows]
  );

  const selectedList = useMemo(() => {
    if (scope === 'top3') {
      const top = rankedRows.filter((r) => r.rank !== null && r.rank <= 3);
      return top.length > 0 ? top : rankedRows.slice(0, 3);
    }
    if (scope === 'top5') {
      const top = rankedRows.filter((r) => r.rank !== null && r.rank <= 5);
      return top.length > 0 ? top : rankedRows.slice(0, 5);
    }
    if (scope === 'gradeA') {
      return rankedRows.filter((r) => r.grade === 'A');
    }
    if (scope === 'all') {
      return rankedRows;
    }
    const found = rankedRows.find((r) => r.student.id === selectedStudentId) ?? rankedRows[0];
    return found ? [found] : [];
  }, [rankedRows, scope, selectedStudentId]);

  const theme = CERT_THEMES[themeKey];
  const preset = AWARD_PRESETS[presetKey];

  return (
    <div className="print-wrapper space-y-4">
      <style>{`@media print { @page { size: A4 landscape; margin: 0; } }`}</style>

      {/* Controls Toolbar (Hidden when printing) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3.5 font-khmer">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Template & Style Switchers */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Language Template Switcher */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTemplate('khmer')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  template === 'khmer'
                    ? 'bg-[#9B0E16] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ប័ណ្ណសរសើរខ្មែរ
              </button>
              <button
                type="button"
                onClick={() => setTemplate('english')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  template === 'english'
                    ? 'bg-[#9B0E16] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English Certificate
              </button>
              <button
                type="button"
                onClick={() => setTemplate('bilingual')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  template === 'bilingual'
                    ? 'bg-[#9B0E16] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ២ ភាសា (KH + EN)
              </button>
            </div>

            {/* Design Style Switcher */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white">
              <Layers className="w-3.5 h-3.5 text-[#9B0E16]" />
              <select
                value={certStyle}
                onChange={(e) => setCertStyle(e.target.value as CertStyle)}
                className="text-xs font-bold bg-transparent focus:outline-none"
              >
                <option value="modern-wave">រចនាប័ទ្មរលកមាសទំនើប ★ (Modern Wave)</option>
                <option value="royal-frame">រចនាប័ទ្មស៊ុមក្បាច់រាជវាំង (Royal Frame)</option>
              </select>
            </div>

            {/* Award Preset */}
            <select
              value={presetKey}
              onChange={(e) => setPresetKey(e.target.value as AwardPresetKey)}
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#E5007E]"
            >
              {Object.entries(AWARD_PRESETS).map(([k, p]) => (
                <option key={k} value={k}>
                  {p.labelKh}
                </option>
              ))}
            </select>

            {/* Theme Picker */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white">
              <Palette className="w-3.5 h-3.5 text-[#E5007E]" />
              <select
                value={themeKey}
                onChange={(e) => setThemeKey(e.target.value as CertThemeKey)}
                className="text-xs font-semibold bg-transparent focus:outline-none"
              >
                {Object.entries(CERT_THEMES).map(([k, t]) => (
                  <option key={k} value={k}>
                    {t.labelKh}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Print Button */}
          <button
            type="button"
            disabled={selectedList.length === 0}
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5007E] hover:bg-[#c8006e] disabled:opacity-40 text-white text-xs font-bold shadow-sm shadow-pink-500/20 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            បោះពុម្ព A4 ផ្ដេក ({selectedList.length} សន្លឹក)
          </button>
        </div>

        {/* Row 2: Student Selection Scope + Options */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600 inline-flex items-center gap-1 mr-1">
              <Users className="w-3.5 h-3.5 text-[#E5007E]" />
              ជ្រើសសិស្ស៖
            </span>
            {(
              [
                ['top3', 'Top 3 (លេខ ១–៣)'],
                ['top5', 'Top 5 (លេខ ១–៥)'],
                ['gradeA', 'និទ្ទេស A'],
                ['all', `ទាំងអស់ (${rows.length})`],
                ['single', 'ជ្រើស ១ នាក់'],
              ] as Array<[SelectionScope, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setScope(key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  scope === key
                    ? 'bg-pink-50 border-[#E5007E] text-[#3A0B2E]'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}

            {scope === 'single' && (
              <select
                value={selectedList[0]?.student.id ?? ''}
                onChange={(e) => onSelectStudentId(e.target.value)}
                className="ml-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-pink-300 bg-pink-50/40"
              >
                {rankedRows.map((r) => (
                  <option key={r.student.id} value={r.student.id}>
                    {r.rank !== null ? `លេខ ${r.rank} — ` : ''}
                    {r.student.name || 'គ្មានឈ្មោះ'} ({formatAvg(r.average)})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-700">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showCambridgeLogo}
                onChange={(e) => setShowCambridgeLogo(e.target.checked)}
                className="accent-[#E5007E]"
              />
              Logo Cambridge
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showMoeysLogo}
                onChange={(e) => setShowMoeysLogo(e.target.checked)}
                className="accent-[#E5007E]"
              />
              ត្រាក្រសួងអប់រំ (MoEYS)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showStats}
                onChange={(e) => setShowStats(e.target.checked)}
                className="accent-[#E5007E]"
              />
              បង្ហាញចំណាត់ថ្នាក់ & មធ្យមភាគ
            </label>
            {template !== 'english' && (
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showKingdomHeader}
                  onChange={(e) => setShowKingdomHeader(e.target.checked)}
                  className="accent-[#E5007E]"
                />
                ព្រះរាជាណាចក្រកម្ពុជា
              </label>
            )}
          </div>
        </div>

        {/* Row 3: Optional Custom Citations, Signer Names, Serial & Date */}
        <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          {template !== 'english' && (
            <div className={template === 'khmer' ? 'md:col-span-4' : 'md:col-span-3'}>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                ខ្លឹមសារសរសើរខ្មែរ (ទុកទទេ = ស្វ័យប្រវត្តិ)
              </label>
              <input
                type="text"
                value={customKhNote}
                onChange={(e) => setCustomKhNote(e.target.value)}
                placeholder="បំពេញស្វ័យប្រវត្តិតាមថ្នាក់ & ចំណាត់ថ្នាក់..."
                className="w-full px-2.5 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
              />
            </div>
          )}

          {template !== 'khmer' && (
            <div className={template === 'english' ? 'md:col-span-4' : 'md:col-span-3'}>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                Custom English Citation (Auto if empty)
              </label>
              <input
                type="text"
                value={customEnNote}
                onChange={(e) => setCustomEnNote(e.target.value)}
                placeholder="Auto-filled with Grade, Rank & Month..."
                className="w-full px-2.5 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
              />
            </div>
          )}

          <div className={template === 'bilingual' ? 'md:col-span-2' : 'md:col-span-2'}>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              ឈ្មោះនាយកសាលា (Principal)
            </label>
            <input
              type="text"
              value={principalDisplay}
              onChange={(e) => setPrincipalDisplay(e.target.value)}
              placeholder="ឧ. School Principal"
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              ឈ្មោះគ្រូបន្ទុកថ្នាក់ (Teacher)
            </label>
            <input
              type="text"
              value={teacherDisplay}
              onChange={(e) => setTeacherDisplay(e.target.value)}
              placeholder="ឧ. Homeroom Teacher"
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>

          <div className={template === 'bilingual' ? 'md:col-span-1' : 'md:col-span-2'}>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              លេខកូដ
            </label>
            <input
              type="text"
              value={serialPrefix}
              onChange={(e) => setSerialPrefix(e.target.value)}
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>

          <div className={template === 'bilingual' ? 'md:col-span-1' : 'md:col-span-2'}>
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              Date (EN)
            </label>
            <input
              type="text"
              value={issueDateEn}
              onChange={(e) => setIssueDateEn(e.target.value)}
              className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#E5007E]"
            />
          </div>
        </div>

        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#E5007E] shrink-0" />
          <span>
            គន្លឹះបោះពុម្ព៖ ប្រព័ន្ធកំណត់ក្រដាស{' '}
            <strong className="text-slate-700">A4 ផ្ដេក (Landscape) ១ ប័ណ្ណ / ១ សន្លឹក</strong>{' '}
            ស្វ័យប្រវត្តិ • សូមធីក <strong className="text-[#E5007E]">Background graphics</strong>{' '}
            ក្នុង Chrome Print ដើម្បីឱ្យរលកមាស-ក្រហម និងត្រា 3D ចេញមកស្អាតពេញលេញ ១០០%!
          </span>
        </div>
      </div>

      {/* Rendered A4 Landscape Certificates */}
      {selectedList.length === 0 ? (
        <div className="no-print bg-white rounded-2xl border border-slate-200 p-12 text-center font-khmer">
          <Medal className="w-10 h-10 text-amber-400 mx-auto mb-2" />
          <div className="text-sm font-bold text-slate-800">
            មិនមានសិស្សត្រូវនឹងលក្ខខណ្ឌនេះទេ (ឧ. មិនទាន់មានសិស្សនិទ្ទេស A)
          </div>
          <p className="text-xs text-slate-500 mt-1">
            សូមជ្រើស «Top 3» ឬ «ទាំងអស់» ដើម្បីបង្កើតប័ណ្ណសរសើរ។
          </p>
        </div>
      ) : (
        <div className="print-container overflow-x-auto space-y-6 pb-8">
          {selectedList.map((result, idx) => (
            <div key={result.student.id} className="cert-item space-y-1.5">
              <div className="no-print max-w-[1123px] mx-auto flex items-center justify-between text-xs font-khmer text-slate-500 px-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <Award className="w-3.5 h-3.5 text-[#9B0E16]" />
                  សន្លឹកទី {idx + 1} / {selectedList.length} — {result.student.name}
                  {result.rank !== null && ` (ចំណាត់ថ្នាក់លេខ ${result.rank})`}
                </span>
                <span className="text-[11px] tabular-nums">A4 Landscape (297 × 210 mm)</span>
              </div>

              {certStyle === 'modern-wave' ? (
                <ModernWaveCertificatePage
                  sheet={sheet}
                  result={result}
                  indexInBatch={idx}
                  template={template}
                  theme={theme}
                  preset={preset}
                  showStats={showStats}
                  showKingdomHeader={showKingdomHeader}
                  showMoeysLogo={showMoeysLogo}
                  showCambridgeLogo={showCambridgeLogo}
                  customKhNote={customKhNote}
                  customEnNote={customEnNote}
                  principalDisplay={principalDisplay}
                  teacherDisplay={teacherDisplay}
                  serialPrefix={serialPrefix}
                  issueDateEn={issueDateEn}
                />
              ) : (
                <RoyalFramedCertificatePage
                  sheet={sheet}
                  result={result}
                  indexInBatch={idx}
                  template={template}
                  theme={theme}
                  preset={preset}
                  showStats={showStats}
                  showKingdomHeader={showKingdomHeader}
                  showMoeysLogo={showMoeysLogo}
                  showCambridgeLogo={showCambridgeLogo}
                  customKhNote={customKhNote}
                  customEnNote={customEnNote}
                  principalDisplay={principalDisplay}
                  teacherDisplay={teacherDisplay}
                  serialPrefix={serialPrefix}
                  issueDateEn={issueDateEn}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
