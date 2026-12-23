import { getCache, setCache } from '../cache';
import type { PlayerProp } from '@/types/match';

const BASE_URL = 'https://v3.football.api-sports.io';
const API_KEY = process.env.API_FOOTBALL_KEY;

async function fetchWithCache<T>(
  key: string,
  endpoint: string,
  params: Record<string, string> = {},
  ttl = 900
): Promise<T | null> {
  const cached = getCache<T>(key);
  if (cached) return cached;

  if (!API_KEY) {
    console.error('API_FOOTBALL_KEY tidak ditemukan di .env.local');
    return null;
  }

  const queryString = new URLSearchParams(params).toString();
  const url = `${BASE_URL}/${endpoint}${queryString ? `?${queryString}` : ''}`;

  try {
    const response = await fetch(url, {
      headers: {
        'x-apisports-key': API_KEY,
        'x-rapidapi-host': 'v3.football.api-sports.io',
      },
    });

    if (!response.ok) {
      console.error(`API-Football error: ${response.status}`);
      return null;
    }

    const data = await response.json();

    // API-Football selalu return response array
    if (data.results === 0) return null;

    setCache(key, data, ttl);
    return data;
  } catch (error) {
    console.error('API-Football fetch error:', error);
    return null;
  }
}

/**
 * Ambil fixtures (jadwal pertandingan) untuk liga tertentu
 */
export async function getFixtures(
  leagueId: number,
  season: string = '2024',
  from?: string,
  to?: string
) {
  const params: Record<string, string> = {
    league: leagueId.toString(),
    season,
  };
  if (from) params.from = from;
  if (to) params.to = to;

  return fetchWithCache<{
    response: Array<{
      fixture: {
        id: number;
        referee: string;
        timezone: string;
        date: string;
        timestamp: number;
        venue: {
          id: number;
          name: string;
          city: string;
        };
      };
      league: {
        id: number;
        name: string;
        country: string;
        logo: string;
        flag: string;
        season: number;
        round: string;
      };
      teams: {
        home: { id: number; name: string; logo: string; winner: boolean | null };
        away: { id: number; name: string; logo: string; winner: boolean | null };
      };
      goals: { home: number | null; away: number | null };
    }>;
  }>(
    `fixtures-${leagueId}-${season}${from ? `-${from}` : ''}${to ? `-${to}` : ''}`,
    'fixtures',
    params,
    600 // 10 menit
  );
}

/**
 * Ambil lineup (formasi pemain) untuk pertandingan tertentu
 */
export async function getLineup(fixtureId: number) {
  return fetchWithCache<{
    response: Array<{
      team: { id: number; name: string; logo: string };
      formation: string;
      startXI: Array<{
        player: {
          id: number;
          name: string;
          number: number;
          pos: string;
          grid: string;
        };
      }>;
      substitutes: Array<{
        player: {
          id: number;
          name: string;
          number: number;
          pos: string;
          grid: string;
        };
      }>;
    }>;
  }>(
    `lineup-${fixtureId}`,
    'fixtures/lineups',
    { fixture: fixtureId.toString() },
    3600 // 1 jam
  );
}

/**
 * Ambil player statistics untuk pertandingan tertentu
 */
export async function getPlayerStats(fixtureId: number) {
  return fetchWithCache<{
    response: Array<{
      team: { id: number; name: string; logo: string };
      players: Array<{
        player: { id: number; name: string };
        statistics: Array<{
          games: {
            minutes: number;
            number: number;
            position: string;
            rating: string;
            captain: boolean;
            substitute: boolean;
          };
          offsides: number;
          shots: { total: number; on: number };
          goals: { total: number; conceded: number; assists: number; saves: number };
          passes: { total: number; key: number; accuracy: string };
          tackles: { total: number; blocks: number; interceptions: number };
          duels: { total: number; won: number };
          dribbles: { attempts: number; success: number; past: number };
          fouls: { drawn: number; committed: number };
          cards: { yellow: number; red: number };
          penalty: { won: number; committed: number; scored: number; missed: number; saved: number };
        }>;
      }>;
    }>;
  }>(
    `player-stats-${fixtureId}`,
    'fixtures/players',
    { fixture: fixtureId.toString() },
    3600 // 1 jam
  );
}

/**
 * Ambil player props (goals, assists, cards) untuk parlay
 */
export async function getPlayerProps(fixtureId: number) {
  const stats = await getPlayerStats(fixtureId);
  if (!stats) return null;

  const props: PlayerProp[] = [];

  stats.response.forEach(teamData => {
    teamData.players.forEach(playerData => {
      const stat = playerData.statistics[0];
      if (!stat) return;

      props.push({
        playerId: playerData.player.id,
        playerName: playerData.player.name,
        teamId: teamData.team.id,
        teamName: teamData.team.name,
        goals: stat.goals?.total || 0,
        assists: stat.goals?.assists || 0,
        shots: stat.shots?.total || 0,
        shotsOnTarget: stat.shots?.on || 0,
        passes: stat.passes?.total || 0,
        keyPasses: stat.passes?.key || 0,
        tackles: stat.tackles?.total || 0,
        interceptions: stat.tackles?.interceptions || 0,
        yellowCards: stat.cards?.yellow || 0,
        redCards: stat.cards?.red || 0,
        rating: stat.games?.rating ? parseFloat(stat.games.rating) : 0,
      });
    });
  });

  return props;
}

/**
 * Ambil predictions untuk pertandingan tertentu
 * Note: Fitur ini mungkin butuh subscription premium
 */
export async function getPredictions(fixtureId: number) {
  return fetchWithCache<{
    response: Array<{
      predictions: {
        winner: { id: number; name: string; comment: string };
        win_or_draw: boolean;
        under_over: string | null;
        goals: { home: string; away: string };
        advice: string;
        percent: { home: string; draw: string; away: string };
      };
    }>;
  }>(
    `predictions-${fixtureId}`,
    'predictions',
    { fixture: fixtureId.toString() },
    3600 // 1 jam
  );
}

/**
 * Ambil leagues (daftar liga) yang tersedia
 */
export async function getLeagues(country?: string) {
  const params: Record<string, string> = {};
  if (country) params.country = country;

  return fetchWithCache<{
    response: Array<{
      league: {
        id: number;
        name: string;
        type: string;
        logo: string;
      };
      country: {
        name: string;
        code: string;
        flag: string;
      };
      seasons: Array<{
        year: number;
        start: string;
        end: string;
        current: boolean;
      }>;
    }>;
  }>(
    `leagues${country ? `-${country}` : ''}`,
    'leagues',
    params,
    86400 // 24 jam
  );
}