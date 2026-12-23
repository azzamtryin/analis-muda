import { NextResponse } from 'next/server';
import { getStandings } from '@/lib/api/footballData';
import {
  getOddsForLeague,
  parseOddsData,
  findMatchingOdds,
  LEAGUE_TO_ODDS_SPORT,
} from '@/lib/api/oddsApi';
import { runPoissonModel } from '@/lib/math/poisson';
import { findBestTarget } from '@/lib/math/valueFinder';

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { matchId, homeTeam, awayTeam, homeTeamId, awayTeamId, leagueCode } = body;

    if (!homeTeam || !awayTeam) {
      return NextResponse.json(
        { error: 'homeTeam dan awayTeam wajib diisi' },
        { status: 400 }
      );
    }

    const code = leagueCode || 'SA';
    const oddsSportKey = LEAGUE_TO_ODDS_SPORT[code] || 'soccer_italy_serie_a';

    // 1. Ambil klasemen & statistik gol asli dari football-data.org
    const standingsData = await getStandings(code);
    const totalTable =
      standingsData?.standings?.find((s) => s.type === 'TOTAL')?.table ||
      standingsData?.standings?.[0]?.table ||
      [];

    let homeXg = 1.45;
    let awayXg = 1.15;
    let homeStats: any = null;
    let awayStats: any = null;
    let dataSource = 'Estimasi Default';

    if (totalTable.length > 0) {
      // Hitung rata-rata gol per laga di liga ini
      const totalGames = totalTable.reduce((acc, row) => acc + row.playedGames, 0);
      const totalGoals = totalTable.reduce((acc, row) => acc + row.goalsFor, 0);
      const leagueAvgGoalsPerTeam = totalGames > 0 ? totalGoals / totalGames : 1.35;

      const findTeamRow = (id?: number, name?: string) => {
        if (id) {
          const byId = totalTable.find((r) => r.team.id === id);
          if (byId) return byId;
        }
        const q = (name || '').toLowerCase();
        return totalTable.find(
          (r) =>
            r.team.name.toLowerCase() === q ||
            r.team.shortName?.toLowerCase() === q
        );
      };

      const homeRow = findTeamRow(homeTeamId, homeTeam);
      const awayRow = findTeamRow(awayTeamId, awayTeam);

      if (homeRow && awayRow && homeRow.playedGames > 0 && awayRow.playedGames > 0) {
        const homeAttack = (homeRow.goalsFor / homeRow.playedGames) / leagueAvgGoalsPerTeam;
        const homeDefense = (homeRow.goalsAgainst / homeRow.playedGames) / leagueAvgGoalsPerTeam;
        const awayAttack = (awayRow.goalsFor / awayRow.playedGames) / leagueAvgGoalsPerTeam;
        const awayDefense = (awayRow.goalsAgainst / awayRow.playedGames) / leagueAvgGoalsPerTeam;

        // Faktor kandang (~+12% kandang, -8% tandang)
        homeXg = clamp(homeAttack * awayDefense * leagueAvgGoalsPerTeam * 1.12, 0.35, 3.8);
        awayXg = clamp(awayAttack * homeDefense * leagueAvgGoalsPerTeam * 0.92, 0.30, 3.4);
        dataSource = `Klasemen ${code} (Real Stats)`;

        homeStats = {
          position: homeRow.position,
          played: homeRow.playedGames,
          won: homeRow.won,
          draw: homeRow.draw,
          lost: homeRow.lost,
          points: homeRow.points,
          gfPerGame: Number((homeRow.goalsFor / homeRow.playedGames).toFixed(2)),
          gaPerGame: Number((homeRow.goalsAgainst / homeRow.playedGames).toFixed(2)),
        };

        awayStats = {
          position: awayRow.position,
          played: awayRow.playedGames,
          won: awayRow.won,
          draw: awayRow.draw,
          lost: awayRow.lost,
          points: awayRow.points,
          gfPerGame: Number((awayRow.goalsFor / awayRow.playedGames).toFixed(2)),
          gaPerGame: Number((awayRow.goalsAgainst / awayRow.playedGames).toFixed(2)),
        };
      }
    }

    const poissonAnalysis = runPoissonModel(homeXg, awayXg);

    // 2. Ambil data odds pasar dari The Odds API
    const oddsData = await getOddsForLeague(oddsSportKey);
    let matchOdds = null;
    let oddsSource = 'Fair Odds (Poisson)';

    if (oddsData && oddsData.length > 0) {
      const matched = findMatchingOdds(oddsData, homeTeam, awayTeam);
      if (matched) {
        matchOdds = parseOddsData(matched);
        if (matchOdds) {
          oddsSource = `Bookmaker (${matchOdds.bookmaker})`;
        }
      }
    }

    // Fallback ke fair odds dari Poisson jika match belum rilis di bookmaker
    if (!matchOdds) {
      const toFairOdds = (pct: number) => Number((100 / Math.max(pct, 2)).toFixed(2));
      matchOdds = {
        matchId: String(matchId),
        homeTeam,
        awayTeam,
        commenceTime: new Date().toISOString(),
        bookmaker: 'Poisson Fair Odds',
        markets: {
          h2h: {
            home: toFairOdds(poissonAnalysis.homeWin),
            draw: toFairOdds(poissonAnalysis.draw),
            away: toFairOdds(poissonAnalysis.awayWin),
          },
          totals: {
            over: toFairOdds(poissonAnalysis.over25),
            under: toFairOdds(100 - poissonAnalysis.over25),
            line: 2.5,
          },
          btts: null,
        },
      };
    }

    // 3. Hitung value bets
    let bestTargets: ReturnType<typeof findBestTarget> | null = null;
    if (matchOdds?.markets.h2h && matchOdds?.markets.totals) {
      bestTargets = findBestTarget(poissonAnalysis, {
        home: matchOdds.markets.h2h.home,
        draw: matchOdds.markets.h2h.draw,
        away: matchOdds.markets.h2h.away,
        over25: matchOdds.markets.totals.over,
        under25: matchOdds.markets.totals.under,
        bttsYes: Number((100 / Math.max(poissonAnalysis.bttsYes, 5)).toFixed(2)),
        bttsNo: Number((100 / Math.max(100 - poissonAnalysis.bttsYes, 5)).toFixed(2)),
      });
    }

    return NextResponse.json({
      match: {
        homeTeam,
        awayTeam,
        matchId,
        leagueCode: code,
      },
      analysis: {
        dataSource,
        oddsSource,
        teamStats: {
          home: homeStats,
          away: awayStats,
        },
        expectedGoals: {
          home: Number(homeXg.toFixed(2)),
          away: Number(awayXg.toFixed(2)),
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