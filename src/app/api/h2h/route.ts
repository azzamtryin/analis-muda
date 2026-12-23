import { NextResponse } from 'next/server';
import { getCache, setCache } from '@/lib/cache';

const BASE_URL = 'https://api.football-data.org/v4';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const homeTeamId = Number(searchParams.get('homeTeamId'));
  const awayTeamId = Number(searchParams.get('awayTeamId'));
  const homeTeamName = searchParams.get('homeTeamName') || 'Home Team';
  const awayTeamName = searchParams.get('awayTeamName') || 'Away Team';

  if (!homeTeamId || !awayTeamId) {
    return NextResponse.json(
      { error: 'homeTeamId dan awayTeamId wajib diisi' },
      { status: 400 }
    );
  }

  const cacheKey = `h2h-final-${homeTeamId}-${awayTeamId}`;
  const cached = getCache<{ matches: unknown[] }>(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const apiKey = process.env.FOOTBALL_DATA_KEY;
  let h2hMatches: any[] = [];

  if (apiKey) {
    try {
      // Coba fetch dari endpoint head2head resmi v4
      const res = await fetch(`${BASE_URL}/matches?head2head=${homeTeamId}&limit=100`, {
        headers: { 'X-Auth-Token': apiKey },
      });

      if (res.ok) {
        const data = await res.json();
        const matches = Array.isArray(data.matches) ? data.matches : [];
        h2hMatches = matches
          .filter(
            (m: any) =>
              m.status === 'FINISHED' &&
              ((m.homeTeam?.id === homeTeamId && m.awayTeam?.id === awayTeamId) ||
               (m.homeTeam?.id === awayTeamId && m.awayTeam?.id === homeTeamId))
          )
          .sort((a: any, b: any) => new Date(b.utcDate).getTime() - new Date(a.utcDate).getTime())
          .slice(0, 5);
      }
    } catch (e) {
      console.error('API head2head error:', e);
    }
  }

  // Free tier API limitation: H2H data tidak tersedia untuk banyak kompetisi.
  // Jika kosong, biarkan kosong. UI akan tampilkan pesan "Premium API required".

  const payload = { matches: h2hMatches };
  setCache(cacheKey, payload, 1800);
  return NextResponse.json(payload);
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';