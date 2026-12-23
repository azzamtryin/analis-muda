import { NextResponse } from 'next/server';
import { getOddsForLeague, parseOddsData } from '@/lib/api/oddsApi';
import { runPoissonModel } from '@/lib/math/poisson';
import { findBestTarget } from '@/lib/math/valueFinder';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { matchId, homeTeam, awayTeam, league } = body;

    if (!homeTeam || !awayTeam) {
      return NextResponse.json(
        { error: 'homeTeam dan awayTeam wajib diisi' },
        { status: 400 }
      );
    }

    // 1. Ambil data odds dari API
    const oddsData = await getOddsForLeague(league || 'soccer_italy_serie_a');

    // Cari odds untuk match ini
    let matchOdds = null;
    if (oddsData) {
      const match = oddsData.find(
        m => m.home_team === homeTeam && m.away_team === awayTeam
      );
      if (match) {
        matchOdds = parseOddsData(match);
      }
    }

    // 2. Hitung expected goals (xG) menggunakan Poisson
    // Untuk demo, pakai rata-rata liga (nanti bisa pakai data real dari standings)
    const homeXg = 1.5; // Placeholder - nanti diganti dengan data real
    const awayXg = 1.2; // Placeholder

    const poissonAnalysis = runPoissonModel(homeXg, awayXg);

    // 3. Kalau ada odds dari API, cari best value
    let bestTargets: ReturnType<typeof findBestTarget> | null = null;
    if (matchOdds?.markets.h2h && matchOdds?.markets.totals) {
      const marketOdds = {
        home: matchOdds.markets.h2h.home,
        draw: matchOdds.markets.h2h.draw,
        away: matchOdds.markets.h2h.away,
        over25: matchOdds.markets.totals.over,
        under25: matchOdds.markets.totals.under,
        bttsYes: 1.9, // Placeholder - odds API mungkin ga ada BTTS
        bttsNo: 1.9,
      };

      bestTargets = findBestTarget(poissonAnalysis, marketOdds);
    }

    // 4. Response gabungan
    return NextResponse.json({
      match: {
        homeTeam,
        awayTeam,
        matchId,
      },
      analysis: {
        expectedGoals: {
          home: homeXg,
          away: awayXg,
        },
        poisson: poissonAnalysis,
        odds: matchOdds,
        bestValue: bestTargets,
      },
    });
  } catch (error) {
    console.error('Error di /api/analyze:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';