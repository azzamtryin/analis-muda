import type { PoissonAnalysis, TargetPick } from '@/types/match';

export interface SimpleMarketOdds {
  home: number;
  draw: number;
  away: number;
  over25: number;
  under25: number;
  bttsYes?: number;
  bttsNo?: number;
}

function getRecommendation(edge: number): TargetPick['recommendation'] {
  if (edge >= 0.08) return 'STRONG_BUY';
  if (edge >= 0.03) return 'BUY';
  if (edge >= -0.02) return 'NEUTRAL';
  return 'SELL';
}

export function findBestTarget(
  analysis: PoissonAnalysis,
  odds: SimpleMarketOdds
): TargetPick {
  const homeProb = analysis.homeWin / 100;
  const drawProb = analysis.draw / 100;
  const awayProb = analysis.awayWin / 100;
  const over25Prob = analysis.over25 / 100;
  const bttsYesProb = analysis.bttsYes / 100;

  const candidates: Array<{
    market: TargetPick['market'];
    marketDisplay: string;
    probability: number;
    odds: number;
  }> = [
    {
      market: 'homeWin',
      marketDisplay: 'Home Win',
      probability: homeProb,
      odds: odds.home,
    },
    {
      market: 'draw',
      marketDisplay: 'Draw',
      probability: drawProb,
      odds: odds.draw,
    },
    {
      market: 'awayWin',
      marketDisplay: 'Away Win',
      probability: awayProb,
      odds: odds.away,
    },
    {
      market: 'over',
      marketDisplay: 'Over 2.5',
      probability: over25Prob,
      odds: odds.over25,
    },
    {
      market: 'under',
      marketDisplay: 'Under 2.5',
      probability: 1 - over25Prob,
      odds: odds.under25,
    },
  ];

  if (odds.bttsYes) {
    candidates.push({
      market: 'btts-yes',
      marketDisplay: 'BTTS Yes',
      probability: bttsYesProb,
      odds: odds.bttsYes,
    });
  }

  if (odds.bttsNo) {
    candidates.push({
      market: 'btts-no',
      marketDisplay: 'BTTS No',
      probability: 1 - bttsYesProb,
      odds: odds.bttsNo,
    });
  }

  const scored: TargetPick[] = candidates
    .map((c) => {
      const impliedProb = 1 / c.odds;
      const edge = Number((c.probability - impliedProb).toFixed(4));
      return {
        market: c.market,
        marketDisplay: c.marketDisplay,
        odds: c.odds,
        probability: c.probability,
        edge,
        recommendation: getRecommendation(edge),
      };
    })
    .sort((a, b) => b.edge - a.edge);

  return scored[0];
}