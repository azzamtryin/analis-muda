/**
 * Satu leg dalam parlay slip
 */
export interface ParlayLeg {
  id: string; // Unique ID untuk leg ini
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  market: 'homeWin' | 'draw' | 'awayWin' | 'over' | 'under' | 'btts-yes' | 'btts-no' | 'correct-score';
  marketDisplay: string; // e.g., "Home Win", "Over 2.5"
  odds: number; // Decimal odds
  probability: number; // Implied probability (0-1)
  addedAt: number; // Timestamp saat ditambah
}

/**
 * Parlay slip lengkap
 */
export interface ParlaySlip {
  id: string;
  legs: ParlayLeg[];
  stake: number; // Jumlah uang yang dipertaruhkan
  totalOdds: number; // Odds keseluruhan (perkalian semua odds)
  potentialPayout: number; // Potential winnings
  impliedProbability: number; // Probability kemenangan parlay (%)
  createdAt: number;
  updatedAt: number;
}

/**
 * Rekomendasi parlay dari sistem
 */
export interface ParlayRecommendation {
  legs: ParlayLeg[];
  recommendedStake: number;
  expectedValue: number; // EV calculation
  riskScore: number; // 0-100 (100 = very risky)
  winRate: number; // Estimated win rate (%)
  reasoning: string; // Penjelasan mengapa kombinasi ini bagus
}