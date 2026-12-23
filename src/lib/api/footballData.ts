import { getCache, setCache } from '../cache';
import type { MatchData, TeamInfo, MarketOdds } from '@/types/match';

const BASE_URL = 'https://api.football-data.org/v4';
const API_KEY = process.env.FOOTBALL_DATA_KEY;

async function fetchWithCache<T>(
  key: string,
  url: string,
  ttl = 900
): Promise<T | null> {
  // Cek cache dulu
  const cached = getCache<T>(key);
  if (cached) return cached;

  if (!API_KEY) {
    console.error('FOOTBALL_DATA_KEY tidak ditemukan di .env.local');
    return null;
  }

  try {
    const response = await fetch(url, {
      headers: { 'X-Auth-Token': API_KEY },
    });

    if (!response.ok) {
      console.error(`Football API error: ${response.status}`);
      return null;
    }

    const data = await response.json();
    setCache(key, data, ttl);
    return data;
  } catch (error) {
    console.error('Fetch error:', error);
    return null;
  }
}

/**
 * Ambil daftar kompetisi yang tersedia
 */
export async function getCompetitions() {
  return fetchWithCache<{ competitions: Array<{ id: number; name: string; code: string; area: { name: string } }> }>(
    'competitions-list',
    `${BASE_URL}/competitions`,
    3600 // 1 jam
  );
}

/**
 * Ambil jadwal pertandigan berdasarkan kompetisi
 * @param competitionCode - Kode kompetisi (contoh: 'SA' untuk Serie A, 'PL' untuk Premier League)
 */
export async function getMatches(competitionCode: string) {
  return fetchWithCache<{ matches: MatchData[] }>(
    `matches-${competitionCode}`,
    `${BASE_URL}/competitions/${competitionCode}/matches?status=SCHEDULED&limit=20`,
    900 // 15 menit
  );
}

/**
 * Ambil detail satu pertandigan
 */
export async function getMatchById(matchId: number) {
  return fetchWithCache<MatchData>(
    `match-${matchId}`,
    `${BASE_URL}/matches/${matchId}`,
    600 // 10 menit
  );
}

/**
 * Ambil ranking/klasemen liga
 */
export async function getStandings(competitionCode: string, matchday?: number) {
  const dayParam = matchday ? `&matchday=${matchday}` : '';
  return fetchWithCache<{ competition: { id: number; name: string }; standings: Array<{ type: string; table: Array<{ position: number; team: TeamInfo; playedGames: number; won: number; draw: number; lost: number; points: number; goalsFor: number; goalsAgainst: number }> }> }>(
    `standings-${competitionCode}${matchday ? `-${matchday}` : ''}`,
    `${BASE_URL}/competitions/${competitionCode}/standings?${dayParam}`,
    1800 // 30 menit
  );
}

/**
 * Ambil head-to-head antara dua tim
 */
export async function getHeadToHead(homeTeamId: number, awayTeamId: number) {
  return fetchWithCache<{ matches: MatchData[] }>(
    `h2h-${homeTeamId}-${awayTeamId}`,
    `${BASE_URL}/matches?head2head=${homeTeamId}&limit=20`,
    1800 // 30 menit
  );
}

/**
 * Ambil info tim
 */
export async function getTeam(teamId: number) {
  return fetchWithCache<{ id: number; name: string; shortName: string; tla: string; crest: string; venue: string; squad: Array<{ id: number; name: string; position: string; nationality: string }> }>(
    `team-${teamId}`,
    `${BASE_URL}/teams/${teamId}`,
    86400 // 24 jam - data tim jarang berubah
  );
}