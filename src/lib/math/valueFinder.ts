import type { PoissonAnalysis, TargetPick } from '@/types/match';

export interface MarketOdds {
  home: number;
  draw: number;
  away: number;
  over25: number;
  under25: number;
  bttsYes: number;
  bttsNo: number;
}

function impliedProbability(odds: number): number {
  if (!Number.isFinite(odds) || odds <= 0) return 0;
  return (1 / odds) * 100;
}

function edge(modelProbability: number, odds: number): number {
  return Number((modelProbability - impliedProbability(odds)).toFixed(2));
}

function recommendation(value: number): TargetPick['recommendation'] {
  if (value >= 5) return 'STRONG_BUY';
  if (value >= 2) return 'BUY';
  if (value >= -2) return 'NEUTRAL';
  return 'SELL';
}

function makePick(
  market: TargetPick['market'],
  marketDisplay: string,
  probability: number,
  odds: number
): TargetPick {
  const pickEdge = edge(probability, odds);

  return {
    market,
    marketDisplay,
    odds,
    probability,
    edge: pickEdge,
    recommendation: recommendation(pickEdge),
  };
}

export function findBestTarget(
  analysis: PoissonAnalysis,
  odds: MarketOdds
): TargetPick[] {
  const picks: TargetPick[] = [
    makePick('homeWin', 'Home Win', analysis.probabilities.homeWin, odds.home),
    makePick('draw', 'Draw', analysis.probabilities.draw, odds.draw),
    makePick('awayWin', 'Away Win', analysis.probabilities.awayWin, odds.away),
    makePick('over', 'Over 2.5', analysis.overUnder.over25, odds.over25),
    makePick('under', 'Under 2.5', 100 - analysis.overUnder.over25, odds.under25),
    makePick('btts-yes', 'BTTS Yes', analysis.btts.yes, odds.bttsYes),
    makePick('btts-no', 'BTTS No', analysis.btts.no, odds.bttsNo),
  ];

  return picks.sort((first, second) => second.edge - first.edge);
}

export function getValueBetsOnly(picks: TargetPick[]): TargetPick[] {
  return picks.filter((pick) => pick.edge > 0);
}

export function getTopPicks(picks: TargetPick[], count = 3): TargetPick[] {
  return picks.slice(0, Math.max(0, count));
}