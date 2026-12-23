'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Zap,
  PlusCircle,
  Trophy,
  BarChart3,
  Shield,
  X,
  CheckCircle2,
  History,
  Target,
} from 'lucide-react';
import type { MatchData } from '@/types/match';
import { useParlayStore } from '@/store/parlayStore';
import { H2HTab } from './H2HTab';

interface MatchCardProps {
  match: MatchData;
  leagueCode?: string;
}

const KNOWN_TEAM_COLORS: Array<[RegExp, string]> = [
  [/arsenal/i, '#EF0107'],
  [/aston villa/i, '#95BFE5'],
  [/bournemouth/i, '#DA291C'],
  [/brentford/i, '#E30613'],
  [/brighton/i, '#0057B8'],
  [/chelsea/i, '#034694'],
  [/crystal palace/i, '#1B458F'],
  [/everton/i, '#003399'],
  [/fulham/i, '#E5E7EB'],
  [/ipswich/i, '#0044A9'],
  [/leeds/i, '#FFCD00'],
  [/leicester/i, '#0053A0'],
  [/liverpool/i, '#C8102E'],
  [/man(chester)?\s*city/i, '#6CABDD'],
  [/man(chester)?\s*united/i, '#DA291C'],
  [/newcastle/i, '#CBD5E1'],
  [/nottingham/i, '#DD0000'],
  [/southampton/i, '#D71920'],
  [/tottenham|spurs/i, '#E5E7EB'],
  [/west ham/i, '#7A263A'],
  [/wolverhampton|wolves/i, '#FDB913'],
  [/milan(?!.*inter)/i, '#FB090B'],
  [/inter(?!.*miami)/i, '#0068A8'],
  [/juventus/i, '#E5E7EB'],
  [/napoli/i, '#009FE3'],
  [/roma/i, '#F0BC42'],
  [/lazio/i, '#87D8F7'],
  [/atalanta/i, '#1E71B8'],
  [/fiorentina/i, '#6C2E9C'],
  [/bologna/i, '#A21C26'],
  [/torino/i, '#8A1E2F'],
  [/como/i, '#005CA9'],
  [/udinese/i, '#CBD5E1'],
  [/real madrid/i, '#FEBE10'],
  [/barcelona/i, '#A50044'],
  [/atletico|atlético/i, '#CB3524'],
  [/sevilla/i, '#D4172E'],
  [/valencia/i, '#FF6A00'],
  [/villarreal/i, '#FFE667'],
  [/real sociedad/i, '#0067B1'],
  [/betis/i, '#00954C'],
  [/athletic/i, '#EE2523'],
  [/girona/i, '#CD2534'],
  [/bayern/i, '#DC052D'],
  [/dortmund|borussia dortmund/i, '#FDE100'],
  [/leverkusen/i, '#E32221'],
  [/leipzig/i, '#DD0741'],
  [/frankfurt/i, '#E1000F'],
  [/stuttgart/i, '#E32219'],
  [/wolfsburg/i, '#65B32E'],
  [/gladbach/i, '#10B981'],
  [/paris|psg/i, '#004170'],
  [/marseille/i, '#2FAEE0'],
  [/lyon/i, '#1D4ED8'],
  [/monaco/i, '#E30613'],
  [/lille/i, '#E01E13'],
];

const FALLBACK_PALETTE = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#06B6D4', '#EF4444'];

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function getLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function shiftColor(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + amount, g + amount, b + amount);
}

function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getFallbackColor(name: string): string {
  for (const [pattern, color] of KNOWN_TEAM_COLORS) {
    if (pattern.test(name)) return color;
  }
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return FALLBACK_PALETTE[Math.abs(hash) % FALLBACK_PALETTE.length];
}

function useTeamAccentColor(crestUrl?: string, teamName = '') {
  const initialColor = useMemo(() => getFallbackColor(teamName), [teamName]);
  const [accent, setAccent] = useState(initialColor);

  useEffect(() => {
    setAccent(initialColor);
    if (!crestUrl) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      if (cancelled) return;
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = new Map<string, { r: number; g: number; b: number; count: number; score: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 180) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          if (lum > 240 || lum < 22 || sat < 0.28) continue;

          const key = `${Math.round(r / 32)}-${Math.round(g / 32)}-${Math.round(b / 32)}`;
          const entry = buckets.get(key) || { r: 0, g: 0, b: 0, count: 0, score: 0 };
          entry.r += r;
          entry.g += g;
          entry.b += b;
          entry.count += 1;
          entry.score += sat;
          buckets.set(key, entry);
        }

        let best: { r: number; g: number; b: number; count: number; score: number } | null = null;
        for (const entry of buckets.values()) {
          if (!best || entry.score > best.score) best = entry;
        }

        if (best && best.count >= 4) {
          const extracted = rgbToHex(best.r / best.count, best.g / best.count, best.b / best.count);
          setAccent(extracted);
        }
      } catch {}
    };

    img.src = crestUrl;
    return () => {
      cancelled = true;
    };
  }, [crestUrl, initialColor]);

  return useMemo(() => {
    const lum = getLuminance(accent);
    const onAccent = lum > 175 ? '#0D0E12' : '#FFFFFF';
    const textOnDark = lum < 90 ? shiftColor(accent, 75) : accent;
    const darker = shiftColor(accent, -28);
    return {
      solid: accent,
      darker,
      onAccent,
      textOnDark,
      softBg: hexWithAlpha(accent, 0.14),
      border: hexWithAlpha(accent, 0.45),
      subtleText: lum > 175 ? 'rgba(13, 14, 18, 0.78)' : 'rgba(255, 255, 255, 0.85)',
    };
  }, [accent]);
}

function TeamCrest({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md';
}) {
  const [imgError, setImgError] = useState(false);
  const sizeCls = size === 'sm' ? 'w-7 h-7' : 'w-10 h-10';
  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setImgError(true)}
        className={`${sizeCls} object-contain drop-shadow-md flex-shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeCls} rounded-full bg-[#1C1E26] border border-[#2B2E38] flex items-center justify-center flex-shrink-0`}
    >
      <Shield className={`${iconCls} text-zinc-400`} />
    </div>
  );
}

const REC_STYLE: Record<string, { label: string; cls: string }> = {
  STRONG_BUY: {
    label: 'STRONG PICK',
    cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  BUY: {
    label: 'VALUE PICK',
    cls: 'bg-white/15 text-white border-white/25',
  },
  NEUTRAL: {
    label: 'FAIR PICK',
    cls: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
  },
  SELL: {
    label: 'HIGH RISK',
    cls: 'bg-zinc-900/60 text-zinc-200 border-white/20',
  },
};

function toPct(val: unknown, fallback = 0): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return num > 0 && num <= 1 ? num * 100 : num;
}

export function MatchCard({ match, leagueCode = 'SA' }: MatchCardProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'analysis' | 'h2h'>('analysis');
  const addLeg = useParlayStore((state) => state.addLeg);
  const homeTheme = useTeamAccentColor(match.homeTeam.crest, match.homeTeam.name);
  const awayTheme = useTeamAccentColor(match.awayTeam.crest, match.awayTeam.name);

  const compName = (match as any).competition?.name || leagueCode;
  const compCode = (match as any).competition?.code || leagueCode;

  const homeShort = match.homeTeam.tla || match.homeTeam.shortName || match.homeTeam.name;
  const awayShort = match.awayTeam.tla || match.awayTeam.shortName || match.awayTeam.name;

  const matchDate = new Date(match.utcDate);
  const formattedDate = matchDate.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  async function handleAnalyze() {
    setAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId: match.id,
          homeTeam: match.homeTeam.name,
          awayTeam: match.awayTeam.name,
          homeTeamId: match.homeTeam.id,
          awayTeamId: match.awayTeam.id,
          leagueCode: compCode === 'ALL' ? 'SA' : compCode,
        }),
      });

      if (!response.ok) throw new Error('Analisis gagal');
      const data = await response.json();
      setAnalysis(data.analysis);
    } catch (error) {
      console.error('Analyze error:', error);
      alert('Gagal menganalisis pertandingan. Coba lagi nanti.');
    } finally {
      setAnalyzing(false);
    }
  }

  function addPick(market: string, display: string, odds: number, probability: number) {
    addLeg({
      id: `${match.id}-${market}`,
      matchId: match.id.toString(),
      homeTeam: match.homeTeam.name,
      awayTeam: match.awayTeam.name,
      market: market as any,
      marketDisplay: display,
      odds,
      probability,
      addedAt: Date.now(),
    });
    setAddedKey(market);
    setTimeout(() => setAddedKey(null), 1500);
  }

  const lambdaHome = Number(
    analysis?.poisson?.lambdaHome ?? analysis?.poisson?.homeXg ?? analysis?.expectedGoals?.home ?? 1.45
  );
  const lambdaAway = Number(
    analysis?.poisson?.lambdaAway ?? analysis?.poisson?.awayXg ?? analysis?.expectedGoals?.away ?? 1.15
  );
  const totalExpectedGoals = lambdaHome + lambdaAway;

  const homeWinPct = toPct(
    analysis?.poisson?.homeWin ?? analysis?.poisson?.probabilities?.homeWin,
    45
  );
  const drawPct = toPct(
    analysis?.poisson?.draw ?? analysis?.poisson?.probabilities?.draw,
    27
  );
  const awayWinPct = toPct(
    analysis?.poisson?.awayWin ?? analysis?.poisson?.probabilities?.awayWin,
    28
  );

  const over25Pct = toPct(
    analysis?.poisson?.over25 ?? analysis?.poisson?.overUnder?.over25,
    52
  );
  const under25Pct = Math.max(0, 100 - over25Pct);

  const rawBtts = analysis?.poisson?.btts;
  const fallbackBttsYes = (1 - Math.exp(-lambdaHome)) * (1 - Math.exp(-lambdaAway)) * 100;
  const bttsYesPct =
    rawBtts && typeof rawBtts === 'object'
      ? toPct(rawBtts.yes, fallbackBttsYes)
      : typeof rawBtts === 'number'
        ? toPct(rawBtts, fallbackBttsYes)
        : fallbackBttsYes;
  const bttsNoPct =
    rawBtts && typeof rawBtts === 'object' && rawBtts.no !== undefined
      ? toPct(rawBtts.no, 100 - bttsYesPct)
      : Math.max(0, 100 - bttsYesPct);

  const bttsYesOdds = Number(
    analysis?.odds?.markets?.btts?.yes ??
      (typeof analysis?.odds?.markets?.btts === 'number' ? analysis.odds.markets.btts : 1.85)
  );
  const bttsNoOdds = Number(analysis?.odds?.markets?.btts?.no ?? 1.9);

  const homeOdds = Number(analysis?.odds?.markets?.h2h?.home || 2.0);
  const drawOdds = Number(analysis?.odds?.markets?.h2h?.draw || 3.2);
  const awayOdds = Number(analysis?.odds?.markets?.h2h?.away || 2.8);
  const overOdds = Number(analysis?.odds?.markets?.totals?.over || 1.95);
  const underOdds = Number(analysis?.odds?.markets?.totals?.under || 1.85);

  // API lama mengembalikan bestValue sebagai array; API baru mengembalikan object.
  // Normalisasi di UI supaya deployment lama tidak menghasilkan NaN.
  const rawBestPick = analysis?.bestValue;
  const bestPick = Array.isArray(rawBestPick) ? rawBestPick[0] : rawBestPick;
  const bestPickProbability = toPct(bestPick?.probability, 0);
  const bestPickEdge = Number.isFinite(Number(bestPick?.edge)) ? Number(bestPick.edge) : 0;
  const bestPickOdds = Number.isFinite(Number(bestPick?.odds)) && Number(bestPick.odds) > 0
    ? Number(bestPick.odds)
    : 2;
  const recMeta = bestPick ? REC_STYLE[bestPick.recommendation] || REC_STYLE.NEUTRAL : null;
  const max1x2 = Math.max(homeWinPct, drawPct, awayWinPct);

  const bestPickReason = useMemo(() => {
    if (!bestPick) return '';
    const market = String(bestPick.market || '').toLowerCase();
    const probPct = bestPickProbability.toFixed(1);
    const oddsVal = bestPickOdds;
    const impliedPct = oddsVal > 0 ? ((1 / oddsVal) * 100).toFixed(1) : '0.0';
    const edgeVal = bestPickEdge;
    const edgeStr = `${edgeVal >= 0 ? '+' : ''}${edgeVal.toFixed(1)}%`;

    const homeStats = analysis?.teamStats?.home;
    const awayStats = analysis?.teamStats?.away;
    const homeLabel = match.homeTeam.shortName || match.homeTeam.name;
    const awayLabel = match.awayTeam.shortName || match.awayTeam.name;

    const parts: string[] = [];

    if (edgeVal > 0) {
      parts.push(
        `Model Poisson memberi peluang ${probPct}% vs implied odds ${impliedPct}% (edge ${edgeStr}).`
      );
    } else {
      parts.push(
        `Peluang tertinggi dari simulasi Poisson di angka ${probPct}% (implied odds ${impliedPct}%).`
      );
    }

    if (market.includes('home')) {
      parts.push(
        `Proyeksi gol ${homeLabel} ${lambdaHome.toFixed(2)} vs ${awayLabel} ${lambdaAway.toFixed(2)}.`
      );
      if (homeStats && awayStats) {
        parts.push(
          `Klasemen: ${homeLabel} #${homeStats.position} (${homeStats.points} PTS) vs ${awayLabel} #${awayStats.position} (${awayStats.points} PTS).`
        );
      }
    } else if (market.includes('away')) {
      parts.push(
        `Proyeksi gol ${awayLabel} ${lambdaAway.toFixed(2)} lebih tajam dari ${homeLabel} ${lambdaHome.toFixed(2)}.`
      );
      if (homeStats && awayStats) {
        parts.push(
          `Klasemen: ${awayLabel} #${awayStats.position} (${awayStats.points} PTS) vs ${homeLabel} #${homeStats.position} (${homeStats.points} PTS).`
        );
      }
    } else if (market.includes('draw')) {
      parts.push(
        `Kekuatan kedua tim berimbang dengan xG ${lambdaHome.toFixed(2)} vs ${lambdaAway.toFixed(2)} (selisih ${Math.abs(lambdaHome - lambdaAway).toFixed(2)}).`
      );
    } else if (market.includes('over')) {
      parts.push(
        `Total proyeksi gol ${totalExpectedGoals.toFixed(2)} melewati garis 2.5 (${homeLabel} ${lambdaHome.toFixed(2)} + ${awayLabel} ${lambdaAway.toFixed(2)}).`
      );
    } else if (market.includes('under')) {
      parts.push(
        `Total proyeksi gol ${totalExpectedGoals.toFixed(2)} cenderung rendah di bawah 2.5 gol.`
      );
    } else if (market.includes('btts-yes') || (market.includes('btts') && !market.includes('no'))) {
      parts.push(
        `Kedua tim diproyeksikan mampu mencetak gol (${homeLabel} ${lambdaHome.toFixed(2)} & ${awayLabel} ${lambdaAway.toFixed(2)} xG).`
      );
    } else if (market.includes('btts-no')) {
      parts.push(
        `Salah satu tim berpeluang gagal mencetak gol (xG terendah ${Math.min(lambdaHome, lambdaAway).toFixed(2)}).`
      );
    } else {
      parts.push(
        `Proyeksi total gol ${totalExpectedGoals.toFixed(2)} (${homeLabel} ${lambdaHome.toFixed(2)} - ${awayLabel} ${lambdaAway.toFixed(2)}).`
      );
    }

    return parts.join(' ');
  }, [bestPick, analysis, match.homeTeam, match.awayTeam, lambdaHome, lambdaAway, totalExpectedGoals]);

  const primaryTheme = awayWinPct > homeWinPct && awayWinPct > drawPct ? awayTheme : homeTheme;
  const winner1x2Color =
    homeWinPct === max1x2
      ? homeTheme.textOnDark
      : awayWinPct === max1x2
        ? awayTheme.textOnDark
        : '#FFFFFF';

  return (
    <div
      className="bg-[#14161C] rounded-2xl border border-[#242731] overflow-hidden hover:border-[#323644] transition-colors"
      style={analysis ? { borderColor: primaryTheme.border } : undefined}
    >
      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-zinc-300 bg-[#1C1F27] px-2.5 sm:px-3 py-1 rounded-md border border-[#2A2D38]">
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: homeTheme.textOnDark }} />
              {compName}
            </span>
            <span className="text-xs sm:text-sm font-medium text-zinc-400">{formattedDate}</span>
          </div>
          <span className="text-[11px] sm:text-xs font-bold tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 bg-[#1C1F27] text-zinc-300 rounded border border-[#2A2D38]">
            {match.status}
          </span>
        </div>

        {!analysis ? (
          <>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 items-center mb-5 sm:mb-6">
              <div className="col-span-3 flex items-center justify-end gap-2 sm:gap-3 text-right min-w-0">
                <div className="min-w-0">
                  <p className="font-bold text-white text-sm sm:text-base md:text-lg tracking-tight truncate">
                    {match.homeTeam.shortName || match.homeTeam.name}
                  </p>
                  {match.score?.fullTime?.home !== null &&
                    match.score?.fullTime?.home !== undefined && (
                      <p className="text-xl sm:text-2xl font-black mt-0.5" style={{ color: homeTheme.textOnDark }}>
                        {match.score.fullTime.home}
                      </p>
                    )}
                </div>
                <TeamCrest src={match.homeTeam.crest} name={match.homeTeam.name} />
              </div>

              <div className="col-span-1 text-center">
                <span className="text-[11px] sm:text-xs font-bold text-zinc-500 bg-[#1C1F27] px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded border border-[#2A2D38]">
                  VS
                </span>
              </div>

              <div className="col-span-3 flex items-center justify-start gap-2 sm:gap-3 text-left min-w-0">
                <TeamCrest src={match.awayTeam.crest} name={match.awayTeam.name} />
                <div className="min-w-0">
                  <p className="font-bold text-white text-sm sm:text-base md:text-lg tracking-tight truncate">
                    {match.awayTeam.shortName || match.awayTeam.name}
                  </p>
                  {match.score?.fullTime?.away !== null &&
                    match.score?.fullTime?.away !== undefined && (
                      <p className="text-xl sm:text-2xl font-black mt-0.5" style={{ color: awayTheme.textOnDark }}>
                        {match.score.fullTime.away}
                      </p>
                    )}
                </div>
              </div>
            </div>

            <button
              onClick={handleAnalyze}
              disabled={analyzing}
              className="w-full disabled:opacity-60 font-bold py-3.5 px-4 rounded-xl transition-all hover:brightness-110 text-base flex items-center justify-center gap-2"
              style={{
                backgroundColor: analyzing ? '#27272A' : homeTheme.solid,
                color: analyzing ? '#A1A1AA' : homeTheme.onAccent,
              }}
            >
              {analyzing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Menganalisis Klasemen &amp; Simulasi Poisson...</span>
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  <span>Analisis Pertandingan</span>
                </>
              )}
            </button>
          </>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-[#242731] pb-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab('analysis')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    activeTab === 'analysis'
                      ? 'bg-white text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200 bg-[#1B1E26]'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  Analisis
                </button>
                <button
                  onClick={() => setActiveTab('h2h')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    activeTab === 'h2h'
                      ? 'bg-white text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200 bg-[#1B1E26]'
                  }`}
                >
                  <History className="w-4 h-4" />
                  H2H History
                </button>
              </div>
              <button
                onClick={() => {
                  setAnalysis(null);
                  setActiveTab('analysis');
                }}
                className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white transition-colors py-1.5 px-3 rounded-lg hover:bg-[#1C1F27]"
              >
                <X className="w-4 h-4" />
                Tutup
              </button>
            </div>

            {activeTab === 'analysis' && (
              <div className="space-y-5 sm:space-y-6">
                <div className="flex items-start justify-between gap-3 sm:gap-4">
                  <div className="min-w-0">
                    <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight break-words">
                      <span className="block" style={{ color: homeTheme.textOnDark }}>
                        {match.homeTeam.shortName || match.homeTeam.name}
                      </span>
                      <span className="text-white block">
                        vs {match.awayTeam.shortName || match.awayTeam.name}
                      </span>
                    </h3>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 pt-1 flex-shrink-0">
                    <TeamCrest src={match.homeTeam.crest} name={match.homeTeam.name} size="sm" />
                    <TeamCrest src={match.awayTeam.crest} name={match.awayTeam.name} size="sm" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-y-1 sm:gap-y-2 text-sm sm:text-base border-b border-[#242731] pb-4 sm:pb-5">
                  <span className="text-zinc-500 font-semibold tracking-wider text-[11px] sm:text-xs self-center">
                    PROJECTED
                  </span>
                  <span className="text-zinc-200 font-medium tabular-nums mb-1.5 sm:mb-0">
                    {homeShort} {lambdaHome.toFixed(2)} &bull; {awayShort} {lambdaAway.toFixed(2)} goals
                  </span>

                  <span className="text-zinc-500 font-semibold tracking-wider text-[11px] sm:text-xs self-center">
                    MATCH ODDS
                  </span>
                  <span className="text-zinc-300 tabular-nums mb-1.5 sm:mb-0">
                    {homeShort} @{homeOdds.toFixed(2)} &bull; Draw @{drawOdds.toFixed(2)} &bull;{' '}
                    {awayShort} @{awayOdds.toFixed(2)}
                  </span>

                  <span className="text-zinc-500 font-semibold tracking-wider text-[11px] sm:text-xs self-center">
                    SOURCE
                  </span>
                  <span className="text-zinc-400">
                    {analysis.dataSource || 'Standings'} &bull; {analysis.oddsSource || 'Model Odds'}
                  </span>
                </div>

                {bestPick && recMeta && (
                  <div>
                    <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase mb-2.5 flex items-center gap-1.5">
                      <Target className="w-4 h-4" style={{ color: primaryTheme.textOnDark }} />
                      Our Target
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        addPick(
                          bestPick.market,
                          bestPick.marketDisplay,
                          bestPickOdds,
                          bestPickProbability / 100
                        )
                      }
                      className="w-full text-left rounded-2xl p-4 sm:p-5 transition-all hover:brightness-110 shadow-lg"
                      style={{
                        background: `linear-gradient(135deg, ${primaryTheme.solid}, ${primaryTheme.darker})`,
                        color: primaryTheme.onAccent,
                      }}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="text-base sm:text-lg font-black uppercase tracking-wide">
                              {bestPick.marketDisplay}
                            </span>
                            <span
                              className="text-[11px] sm:text-xs font-bold px-2.5 py-0.5 sm:py-1 rounded-full border"
                              style={{
                                borderColor: primaryTheme.subtleText,
                                color: primaryTheme.onAccent,
                                backgroundColor: 'rgba(0,0,0,0.16)',
                              }}
                            >
                              {recMeta.label}
                            </span>
                          </div>
                          <p className="text-sm sm:text-base tabular-nums" style={{ color: primaryTheme.subtleText }}>
                            Prob {(bestPick.probability * 100).toFixed(1)}% &bull; Edge{' '}
                            {bestPick.edge >= 0 ? '+' : ''}
                            {(bestPick.edge * 100).toFixed(1)}% &bull; Odds @
                            {Number(bestPick.odds).toFixed(2)}
                          </p>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 flex-shrink-0">
                          <p className="text-2xl sm:text-3xl font-black leading-none tabular-nums">
                            {(bestPick.probability * 100).toFixed(0)}%
                          </p>
                          <span className="inline-flex items-center gap-1 text-sm font-bold sm:mt-1.5">
                            {addedKey === bestPick.market ? (
                              <>
                                <CheckCircle2 className="w-4 h-4" />
                                Ditambahkan
                              </>
                            ) : (
                              <>
                                <PlusCircle className="w-4 h-4" />
                                Ambil Pick
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      {bestPickReason && (
                        <div
                          className="mt-4 pt-3 border-t text-sm leading-relaxed"
                          style={{
                            borderColor: 'rgba(255,255,255,0.22)',
                            color: primaryTheme.subtleText,
                          }}
                        >
                          <span className="font-bold" style={{ color: primaryTheme.onAccent }}>
                            Alasan:{' '}
                          </span>
                          {bestPickReason}
                        </div>
                      )}
                    </button>
                  </div>
                )}

                <div>
                  <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase mb-2">
                    Match Result — Klik untuk Add Leg
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      onClick={() =>
                        addPick(
                          'homeWin',
                          `${match.homeTeam.shortName || match.homeTeam.name} Win`,
                          homeOdds,
                          homeWinPct / 100
                        )
                      }
                      className="bg-[#191C24] hover:bg-[#212530] border rounded-xl p-3 text-center transition-colors"
                      style={{
                        borderColor: addedKey === 'homeWin' ? homeTheme.solid : '#262934',
                      }}
                    >
                      <p
                        className="text-2xl font-black tabular-nums"
                        style={{
                          color: homeWinPct === max1x2 ? homeTheme.textOnDark : '#FFFFFF',
                        }}
                      >
                        {homeWinPct.toFixed(0)}%
                      </p>
                      <p className="text-sm text-zinc-300 font-medium mt-1 truncate">
                        {homeShort} win
                      </p>
                      <p className="text-sm text-zinc-400 font-mono mt-1">
                        @{homeOdds.toFixed(2)}
                      </p>
                    </button>

                    <button
                      onClick={() => addPick('draw', 'Draw (Seri)', drawOdds, drawPct / 100)}
                      className="bg-[#191C24] hover:bg-[#212530] border rounded-xl p-3 text-center transition-colors"
                      style={{
                        borderColor: addedKey === 'draw' ? primaryTheme.solid : '#262934',
                      }}
                    >
                      <p
                        className="text-2xl font-black tabular-nums"
                        style={{
                          color: drawPct === max1x2 ? winner1x2Color : '#FFFFFF',
                        }}
                      >
                        {drawPct.toFixed(0)}%
                      </p>
                      <p className="text-sm text-zinc-300 font-medium mt-1">Draw</p>
                      <p className="text-sm text-zinc-400 font-mono mt-1">
                        @{drawOdds.toFixed(2)}
                      </p>
                    </button>

                    <button
                      onClick={() =>
                        addPick(
                          'awayWin',
                          `${match.awayTeam.shortName || match.awayTeam.name} Win`,
                          awayOdds,
                          awayWinPct / 100
                        )
                      }
                      className="bg-[#191C24] hover:bg-[#212530] border rounded-xl p-3 text-center transition-colors"
                      style={{
                        borderColor: addedKey === 'awayWin' ? awayTheme.solid : '#262934',
                      }}
                    >
                      <p
                        className="text-2xl font-black tabular-nums"
                        style={{
                          color: awayWinPct === max1x2 ? awayTheme.textOnDark : '#FFFFFF',
                        }}
                      >
                        {awayWinPct.toFixed(0)}%
                      </p>
                      <p className="text-sm text-zinc-300 font-medium mt-1 truncate">
                        {awayShort} win
                      </p>
                      <p className="text-sm text-zinc-400 font-mono mt-1">
                        @{awayOdds.toFixed(2)}
                      </p>
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase mb-2.5">
                    Goals and Both Teams To Score
                  </p>
                  <div className="space-y-3 bg-[#191C24] border border-[#262934] rounded-xl p-3.5">
                    <button
                      onClick={() => addPick('over', 'Over 2.5 Goals', overOdds, over25Pct / 100)}
                      className="w-full text-left group"
                    >
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="font-medium text-zinc-200 group-hover:text-white">
                          Over 2.5 goals
                        </span>
                        <span className="tabular-nums flex items-center gap-2.5">
                          <span className="text-zinc-400 font-mono">@{overOdds.toFixed(2)}</span>
                          <span className="font-bold text-white w-10 text-right">
                            {over25Pct.toFixed(0)}%
                          </span>
                        </span>
                      </div>
                      <div className="relative h-2 bg-[#2A2D38] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-zinc-200 rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, over25Pct))}%` }}
                        />
                        <span className="absolute left-1/2 top-0 bottom-0 w-px bg-zinc-500/70" />
                      </div>
                    </button>

                    <button
                      onClick={() => addPick('under', 'Under 2.5 Goals', underOdds, under25Pct / 100)}
                      className="w-full text-left group"
                    >
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="font-medium text-zinc-200 group-hover:text-white">
                          Under 2.5 goals
                        </span>
                        <span className="tabular-nums flex items-center gap-2.5">
                          <span className="text-zinc-400 font-mono">@{underOdds.toFixed(2)}</span>
                          <span className="font-bold text-white w-10 text-right">
                            {under25Pct.toFixed(0)}%
                          </span>
                        </span>
                      </div>
                      <div className="relative h-2 bg-[#2A2D38] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-zinc-400 rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, under25Pct))}%` }}
                        />
                        <span className="absolute left-1/2 top-0 bottom-0 w-px bg-zinc-500/70" />
                      </div>
                    </button>

                    <button
                      onClick={() =>
                        addPick('btts-yes', 'Both Teams To Score (Yes)', bttsYesOdds, bttsYesPct / 100)
                      }
                      className="w-full text-left group pt-2 border-t border-[#242731]"
                    >
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span
                          className="font-semibold group-hover:brightness-110"
                          style={{ color: primaryTheme.textOnDark }}
                        >
                          Both teams to score (Yes)
                        </span>
                        <span className="tabular-nums flex items-center gap-2.5">
                          <span className="text-zinc-400 font-mono">@{bttsYesOdds.toFixed(2)}</span>
                          <span className="font-bold text-white w-10 text-right">
                            {bttsYesPct.toFixed(0)}%
                          </span>
                        </span>
                      </div>
                      <div className="relative h-2 bg-[#2A2D38] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(0, bttsYesPct))}%`,
                            backgroundColor: primaryTheme.solid,
                          }}
                        />
                        <span className="absolute left-1/2 top-0 bottom-0 w-px bg-zinc-500/70" />
                      </div>
                    </button>

                    <button
                      onClick={() =>
                        addPick('btts-no', 'Both Teams To Score (No)', bttsNoOdds, bttsNoPct / 100)
                      }
                      className="w-full text-left group"
                    >
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="font-medium text-zinc-200 group-hover:text-white">
                          Both teams to score (No)
                        </span>
                        <span className="tabular-nums flex items-center gap-2.5">
                          <span className="text-zinc-400 font-mono">@{bttsNoOdds.toFixed(2)}</span>
                          <span className="font-bold text-white w-10 text-right">
                            {bttsNoPct.toFixed(0)}%
                          </span>
                        </span>
                      </div>
                      <div className="relative h-2 bg-[#2A2D38] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-zinc-500 rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, bttsNoPct))}%` }}
                        />
                        <span className="absolute left-1/2 top-0 bottom-0 w-px bg-zinc-500/70" />
                      </div>
                    </button>

                    <p className="text-sm text-zinc-500 pt-2">
                      Model expects {totalExpectedGoals.toFixed(1)} goals. Garis tengah 50%. Klik baris untuk tambah ke parlay.
                    </p>
                  </div>
                </div>

                {analysis.poisson?.likelyScores?.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase mb-2">
                      Most Likely Scores
                    </p>
                    <div className="grid grid-cols-3 gap-2.5">
                      {analysis.poisson.likelyScores.slice(0, 3).map((item: any, idx: number) => {
                        const [hg, ag] = String(item.score || '1-1')
                          .split('-')
                          .map((n: string) => Number(n));
                        const scoreLabel = hg > ag ? homeShort : hg < ag ? awayShort : 'draw';
                        return (
                          <div
                            key={idx}
                            className="bg-[#191C24] border border-[#262934] rounded-xl p-3 text-center"
                          >
                            <p className="text-lg font-black text-white font-mono">
                              {item.score}
                            </p>
                            <p className="text-sm text-zinc-400 mt-0.5 tabular-nums">
                              {Number(item.probability).toFixed(1)}% &bull; {scoreLabel}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(analysis.teamStats?.home || analysis.teamStats?.away) && (
                  <div>
                    <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase mb-2">
                      Form &amp; Standings
                    </p>
                    <div className="space-y-2 text-sm">
                      {analysis.teamStats.home && (
                        <div className="bg-[#191C24] px-3.5 py-2.5 rounded-xl border border-[#262934] flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold truncate" style={{ color: homeTheme.textOnDark }}>
                              {match.homeTeam.shortName || match.homeTeam.name}{' '}
                              <span className="text-zinc-400 font-normal">
                                (W{analysis.teamStats.home.won}-D{analysis.teamStats.home.draw}-L
                                {analysis.teamStats.home.lost})
                              </span>
                            </p>
                            <p className="text-sm text-zinc-400 mt-1">
                              Gol/Laga {analysis.teamStats.home.gfPerGame} &bull; Kebobolan{' '}
                              {analysis.teamStats.home.gaPerGame}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-zinc-200 bg-[#242731] px-2.5 py-1 rounded-md flex-shrink-0">
                            #{analysis.teamStats.home.position} &bull; {analysis.teamStats.home.points} PTS
                          </span>
                        </div>
                      )}
                      {analysis.teamStats.away && (
                        <div className="bg-[#191C24] px-3.5 py-2.5 rounded-xl border border-[#262934] flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold truncate" style={{ color: awayTheme.textOnDark }}>
                              {match.awayTeam.shortName || match.awayTeam.name}{' '}
                              <span className="text-zinc-400 font-normal">
                                (W{analysis.teamStats.away.won}-D{analysis.teamStats.away.draw}-L
                                {analysis.teamStats.away.lost})
                              </span>
                            </p>
                            <p className="text-sm text-zinc-400 mt-1">
                              Gol/Laga {analysis.teamStats.away.gfPerGame} &bull; Kebobolan{' '}
                              {analysis.teamStats.away.gaPerGame}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-zinc-200 bg-[#242731] px-2.5 py-1 rounded-md flex-shrink-0">
                            #{analysis.teamStats.away.position} &bull; {analysis.teamStats.away.points} PTS
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'h2h' && <H2HTab match={match} />}
          </div>
        )}
      </div>
    </div>
  );
}