import { NextResponse } from 'next/server';
import { getMatches } from '@/lib/api/footballData';

const ALL_LEAGUES = ['CL', 'EL', 'PL', 'PD', 'SA', 'BL1', 'FL1', 'DED', 'PPL', 'TSL', 'ELC', 'BSA'];

const LEAGUE_LABELS: Record<string, string> = {
  CL: 'Champions League',
  EL: 'Europa League',
  PL: 'Premier League',
  PD: 'La Liga',
  SA: 'Serie A',
  BL1: 'Bundesliga',
  FL1: 'Ligue 1',
  DED: 'Eredivisie',
  PPL: 'Primeira Liga',
  TSL: 'Süper Lig Turki',
  ELC: 'Championship',
  BSA: 'Brasileirão',
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const league = (searchParams.get('league') || 'ALL').toUpperCase();

  try {
    if (league === 'ALL') {
      const results = await Promise.all(
        ALL_LEAGUES.map(async (code) => {
          const data = await getMatches(code);
          const list = data?.matches || [];
          return list.map((m) => ({
            ...m,
            competition: (m as any).competition || {
              code,
              name: LEAGUE_LABELS[code] || code,
            },
          }));
        })
      );

      const now = Date.now() - 2 * 60 * 60 * 1000;
      const merged = results
        .flat()
        .filter((m) => new Date(m.utcDate).getTime() >= now)
        .sort((a, b) => new Date(a.utcDate).getTime() - new Date(b.utcDate).getTime())
        .slice(0, 60);

      return NextResponse.json({ matches: merged });
    }

    const data = await getMatches(league);

    if (!data) {
      return NextResponse.json(
        { error: 'Gagal mengambil data pertandingan' },
        { status: 500 }
      );
    }

    const matchesWithLeague = (data.matches || []).map((m) => ({
      ...m,
      competition: (m as any).competition || {
        code: league,
        name: LEAGUE_LABELS[league] || league,
      },
    }));

    return NextResponse.json({ ...data, matches: matchesWithLeague });
  } catch (error) {
    console.error('Error di /api/matches:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';