import { NextResponse } from 'next/server';
import { getMatches } from '@/lib/api/footballData';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const league = searchParams.get('league') || 'SA';

  try {
    const data = await getMatches(league);

    if (!data) {
      return NextResponse.json(
        { error: 'Gagal mengambil data pertandingan' },
        { status: 500 }
      );
    }

    return NextResponse.json(data);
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