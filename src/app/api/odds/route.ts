import { NextResponse } from 'next/server';
import { getOddsForLeague } from '@/lib/api/oddsApi';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sport = searchParams.get('sport') || 'soccer_italy_serie_a';

  try {
    const data = await getOddsForLeague(sport);

    if (!data) {
      return NextResponse.json(
        { error: 'Gagal mengambil odds' },
        { status: 500 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error di /api/odds:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';