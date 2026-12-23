export function decimalToAmerican(decimal: number): number {
  if (decimal <= 1) return 0;
  if (decimal >= 2) {
    return Math.round((decimal - 1) * 100);
  }
  return Math.round(-100 / (decimal - 1));
}

export function americanToDecimal(american: number): number {
  if (american === 0) return 1;
  if (american > 0) {
    return Number((american / 100 + 1).toFixed(3));
  }
  return Number((100 / Math.abs(american) + 1).toFixed(3));
}

export function decimalToImpliedProb(decimal: number): number {
  if (decimal <= 1) return 0;
  return Number(((1 / decimal) * 100).toFixed(1));
}

export function formatAmerican(american: number): string {
  return american > 0 ? `+${american}` : `${american}`;
}

export function calculateParlayDecimal(oddsList: number[]): number {
  if (oddsList.length === 0) return 0;
  return Number(oddsList.reduce((acc, o) => acc * o, 1).toFixed(2));
}