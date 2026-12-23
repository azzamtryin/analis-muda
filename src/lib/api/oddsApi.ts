import { getCache, setCache } from '../cache';

const BASE_URL = 'https://api.the-odds-api.com/v4';
const API_KEY = process.env.ODDS_API_KEY;

export const LEAGUE_TO_ODDS_SPORT: Record<string, string> = {
  SA: 'soccer_italy_serie_a',
  PL: 'soccer_epl',
  PD: 'soccer_spain_la_liga',
  BL1: 'soccer_germany_bundesliga',
  FL1: 'soccer_france_ligue_one',
  CL: 'soccer_uefa_champs_league',
  EL: 'soccer_uefa_europa_league',
  UECL: 'soccer_uefa_europa_conference_league',
  TSL: 'soccer_turkey_super_lig',
  DED: 'soccer_netherlands_eredivisie',
  PPL: 'soccer_portugal_primeira_liga',
  ELC: 'soccer_efl_champ',
  BSA: 'soccer_brazil_campeonato',
};

interface OddsResponse {
  id: string;
  sport_key: string;
  sport_title: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: Array<{
    key: string;
    title: string;
    last_update: string;
    markets: Array<{
      key: string;
      last_update: string;
      outcomes: Array<{
        name: string;
        price: number;
        point?: number;
      }>;
    }>;
  }>;
}

async function fetchWithCache<T>(
  key: string,
  url: string,
  ttl = 600
): Promise<T | null> {
  const cached = getCache<T>(key);
  if (cached) return cached;

  if (!API_KEY) {
    console.error('ODDS_API_KEY tidak ditemukan di .env.local');
    return null;
  }

  const separator = url.includes('?') ? '&' : '?';
  const authUrl = `${url}${separator}apiKey=${API_KEY}`;

  try {
    const response = await fetch(authUrl);

    if (!response.ok) {
      console.error(`Odds API error: ${response.status}`);
      return null;
    }

    const data = await response.json();
    setCache(key, data, ttl);
    return data;
  } catch (error) {
    console.error('Odds fetch error:', error);
    return null;
  }
}

export async function getSports() {
  return fetchWithCache<Array<{ key: string; title: string; group: string }>>(
    'sports-list',
    `${BASE_URL}/sports`,
    86400
  );
}

export async function getSoccerOdds(
  regions = 'uk,eu',
  markets = 'h2h,totals'
) {
  return fetchWithCache<OddsResponse[]>(
    `soccer-odds-${regions}-${markets}`,
    `${BASE_URL}/sports/soccer_epl/odds/?regions=${regions}&markets=${markets}&oddsFormat=decimal`,
    300
  );
}

export async function getOddsForLeague(
  sportKey: string,
  regions = 'uk,eu',
  markets = 'h2h,totals'
) {
  return fetchWithCache<OddsResponse[]>(
    `odds-${sportKey}-${regions}-${markets}`,
    `${BASE_URL}/sports/${sportKey}/odds/?regions=${regions}&markets=${markets}&oddsFormat=decimal`,
    600
  );
}

function normalizeTeamName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(fc|cf|sc|ac|as|ss|ssc|us|ud|rc|rcd|cd|ca|club|de|del|la|athletic|real)\b/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

export function findMatchingOdds(
  oddsList: OddsResponse[],
  homeTeam: string,
  awayTeam: string
): OddsResponse | undefined {
  const normHome = normalizeTeamName(homeTeam);
  const normAway = normalizeTeamName(awayTeam);

  return oddsList.find((m) => {
    const oHome = normalizeTeamName(m.home_team);
    const oAway = normalizeTeamName(m.away_team);
    const homeMatch = oHome.includes(normHome) || normHome.includes(oHome);
    const awayMatch = oAway.includes(normAway) || normAway.includes(oAway);
    return homeMatch && awayMatch;
  });
}

export function parseOddsData(odds: OddsResponse) {
  if (!odds.bookmakers || odds.bookmakers.length === 0) {
    return null;
  }

  const bookmaker =
    odds.bookmakers.find((b) => b.key === 'pinnacle' || b.key === 'bet365') ||
    odds.bookmakers[0];

  const result = {
    matchId: odds.id,
    homeTeam: odds.home_team,
    awayTeam: odds.away_team,
    commenceTime: odds.commence_time,
    bookmaker: bookmaker.title,
    markets: {
      h2h: null as { home: number; draw: number; away: number } | null,
      totals: null as { over: number; under: number; line: number } | null,
      btts: null as { yes: number; no: number } | null,
    },
  };

  const h2hMarket = bookmaker.markets.find((m) => m.key === 'h2h');
  if (h2hMarket) {
    const home = h2hMarket.outcomes.find((o) => o.name === odds.home_team);
    const away = h2hMarket.outcomes.find((o) => o.name === odds.away_team);
    const draw = h2hMarket.outcomes.find((o) => o.name === 'Draw');

    if (home && away && draw) {
      result.markets.h2h = {
        home: home.price,
        draw: draw.price,
        away: away.price,
      };
    }
  }

  const totalsMarket = bookmaker.markets.find((m) => m.key === 'totals');
  if (totalsMarket) {
    const over = totalsMarket.outcomes.find((o) => o.name === 'Over');
    const under = totalsMarket.outcomes.find((o) => o.name === 'Under');

    if (over && under) {
      result.markets.totals = {
        over: over.price,
        under: under.price,
        line: over.point || 2.5,
      };
    }
  }

  return result;
}

export function oddsToImpliedProbability(decimalOdds: number): number {
  return 1 / decimalOdds;
}

export function formatOdds(decimalOdds: number): string {
  return decimalOdds.toFixed(2);
}