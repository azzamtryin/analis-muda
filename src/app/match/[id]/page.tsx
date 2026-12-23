import Link from 'next/link';
import { ArrowLeft, Calendar, MapPin, Trophy } from 'lucide-react';
import { getMatchById } from '@/lib/api/footballData';
import { MatchCard } from '@/components/match/MatchCard';

interface MatchDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function MatchDetailPage({ params }: MatchDetailPageProps) {
  const { id } = await params;
  const numericId = Number(id);
  const match =
    Number.isFinite(numericId) && numericId > 0
      ? await getMatchById(numericId)
      : null;

  if (!match) {
    return (
      <div className="min-h-screen bg-[#0D0E12] text-zinc-100 font-mono flex items-center justify-center px-4">
        <div className="max-w-lg w-full bg-[#14161C] border border-[#242731] rounded-3xl p-8 text-center space-y-5 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-[#E8354A]/15 border border-[#E8354A]/30 flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6 text-[#E8354A]" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wide">
              Pertandingan Tidak Ditemukan
            </h1>
            <p className="text-sm text-zinc-400">
              Data laga untuk ID <span className="text-white font-bold">#{id}</span> tidak tersedia atau API key belum dikonfigurasi.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#E8354A] hover:bg-[#d62c40] text-white text-sm font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Match Finder
          </Link>
        </div>
      </div>
    );
  }

  const kickoff = new Date(match.utcDate).toLocaleString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const leagueCode = match.competition?.code || 'SA';
  const leagueName = match.competition?.name || 'Football Match';

  return (
    <div className="min-h-screen bg-[#0D0E12] text-zinc-100 font-mono">
      <header className="bg-[#12141A] border-b border-[#22252F] sticky top-0 z-50">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#181A22] border border-[#252834] text-sm font-bold text-zinc-200 hover:text-white hover:border-zinc-500 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#E8354A]" />
            Match Finder
          </Link>

          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-zinc-400 truncate">
            <Trophy className="w-4 h-4 text-[#E8354A] flex-shrink-0" />
            <span className="truncate">{leagueName}</span>
          </div>
        </div>
      </header>

      <main className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="bg-[#14161C] border border-[#242731] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#F05265]">
              Match Detail #{match.id}
            </p>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              {match.homeTeam.name} vs {match.awayTeam.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-zinc-400">
            <span className="inline-flex items-center gap-1.5 bg-[#181A22] border border-[#252834] px-3 py-1.5 rounded-xl">
              <Calendar className="w-4 h-4 text-zinc-400" />
              {kickoff}
            </span>
            {match.venue && (
              <span className="inline-flex items-center gap-1.5 bg-[#181A22] border border-[#252834] px-3 py-1.5 rounded-xl">
                <MapPin className="w-4 h-4 text-zinc-400" />
                {match.venue}
              </span>
            )}
          </div>
        </div>

        <MatchCard match={match} leagueCode={leagueCode} />
      </main>
    </div>
  );
}