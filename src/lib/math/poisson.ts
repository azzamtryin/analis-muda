import type { LikelyScore, PoissonAnalysis } from "@/types/match";

function factorial(n: number): number {
  if (n <= 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

/**
 * Hitung probabilitas 1X2, Over/Under, BTTS, dan skor paling mungkin
 * berdasarkan expected goals (lambda) tim tuan rumah & tamu.
 */
export function runPoissonModel(
  lambdaHome: number,
  lambdaAway: number,
  maxGoals = 7
): PoissonAnalysis {
  const safeHome = Math.max(0.1, Number(lambdaHome.toFixed(2)));
  const safeAway = Math.max(0.1, Number(lambdaAway.toFixed(2)));

  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;
  let over15 = 0;
  let over25 = 0;
  let over35 = 0;
  let bttsYes = 0;

  const scores: LikelyScore[] = [];

  for (let h = 0; h <= maxGoals; h++) {
    const pHome = poissonPmf(h, safeHome);
    for (let a = 0; a <= maxGoals; a++) {
      const pAway = poissonPmf(a, safeAway);
      const p = pHome * pAway;

      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;

      const total = h + a;
      if (total > 1.5) over15 += p;
      if (total > 2.5) over25 += p;
      if (total > 3.5) over35 += p;
      if (h > 0 && a > 0) bttsYes += p;

      scores.push({
        score: `${h}-${a}`,
        homeGoals: h,
        awayGoals: a,
        probability: Number((p * 100).toFixed(1)),
        outcome: h > a ? "HOME" : h === a ? "DRAW" : "AWAY",
      });
    }
  }

  const likelyScores = scores
    .sort((x, y) => y.probability - x.probability)
    .slice(0, 3);

  const toPct = (v: number) => Number((v * 100).toFixed(1));

  return {
    lambdaHome: safeHome,
    lambdaAway: safeAway,
    totalExpectedGoals: Number((safeHome + safeAway).toFixed(1)),
    homeWin: toPct(homeWin),
    draw: toPct(draw),
    awayWin: toPct(awayWin),
    over15: toPct(over15),
    over25: toPct(over25),
    over35: toPct(over35),
    bttsYes: toPct(bttsYes),
    likelyScores,
  };
}