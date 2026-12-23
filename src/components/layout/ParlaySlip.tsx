'use client';

import { useState } from 'react';
import { useParlayStore } from '@/store/parlayStore';

export function ParlaySlip() {
  const [stake, setStake] = useState<string>('100');
  const legs = useParlayStore((state) => state.legs);
  const removeLeg = useParlayStore((state) => state.removeLeg);
  const clearParlay = useParlayStore((state) => state.clearParlay);
  const getTotalOdds = useParlayStore((state) => state.getTotalOdds);
  const getPotentialPayout = useParlayStore((state) => state.getPotentialPayout);
  const getImpliedProbability = useParlayStore((state) => state.getImpliedProbability);

  const numericStake = parseFloat(stake) || 0;
  const totalOdds = getTotalOdds();
  const payout = getPotentialPayout(numericStake);
  const profit = payout - numericStake;
  const impliedProb = getImpliedProbability();

  return (
    <div className="bg-[#111827] rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900/40 to-indigo-900/40 px-6 py-4 border-b border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-lg">🎯</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Parlay Builder</h2>
              <p className="text-xs text-slate-400">Kombinasi picks untuk payout maksimal</p>
            </div>
          </div>
          {legs.length > 0 && (
            <button
              onClick={clearParlay}
              className="text-xs text-slate-400 hover:text-red-400 transition-colors px-3 py-1.5 bg-slate-800/60 rounded-lg border border-slate-700"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {legs.length === 0 ? (
          <div className="text-center py-10">
            <div className="w-16 h-16 mx-auto bg-slate-900/50 rounded-full flex items-center justify-center border border-slate-800 mb-4">
              <span className="text-slate-500 text-2xl">⚽</span>
            </div>
            <p className="text-slate-400 text-sm mb-2">Parlay slip kosong</p>
            <p className="text-xs text-slate-500">Pilih picks dari analisis pertandingan untuk mulai membangun parlay</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Legs List */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-300">Legs ({legs.length})</h3>
              {legs.map((leg) => (
                <div
                  key={leg.id}
                  className="bg-slate-900/50 rounded-xl border border-slate-800 p-4 relative"
                >
                  <button
                    onClick={() => removeLeg(leg.id)}
                    className="absolute top-3 right-3 text-slate-500 hover:text-red-400 transition-colors"
                  >
                    ✕
                  </button>
                  <div className="flex items-start justify-between">
                    <div className="pr-8">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                          {leg.marketDisplay}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-white">{leg.homeTeam} vs {leg.awayTeam}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-xs text-slate-400">Prob: {(leg.probability * 100).toFixed(0)}%</span>
                        <span className="text-xs bg-blue-900/30 text-blue-300 px-2 py-0.5 rounded border border-blue-800/50">
                          @{leg.odds.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-400">Edge</p>
                      <p className={`text-sm font-bold ${(leg.probability * 100) > (100 / leg.odds) ? 'text-green-400' : 'text-red-400'}`}>
                        {((leg.probability * 100) - (100 / leg.odds)).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Stake Input */}
            <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4">
              <h3 className="text-sm font-semibold text-slate-300 mb-3">Stake & Calculation</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Stake (Rp)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 text-sm">Rp</span>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={stake}
                      onChange={(e) => setStake(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors"
                      placeholder="Contoh: 100000"
                    />
                  </div>
                </div>

                {/* Odds & Probability Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-800/60 rounded-lg p-3 border border-slate-700">
                    <p className="text-xs text-slate-400 mb-1">Total Odds</p>
                    <p className="text-xl font-bold text-white">{totalOdds.toFixed(2)}</p>
                  </div>
                  <div className="bg-slate-800/60 rounded-lg p-3 border border-slate-700">
                    <p className="text-xs text-slate-400 mb-1">Implied Prob</p>
                    <p className="text-xl font-bold text-white">{(impliedProb * 100).toFixed(0)}%</p>
                  </div>
                </div>

                {/* Payout Stats */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-400">Potential Payout</span>
                    <span className="text-lg font-bold text-green-400">Rp {payout.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-400">Potential Profit</span>
                    <span className="text-lg font-bold text-blue-400">Rp {profit.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-400">ROI</span>
                    <span className={`text-sm font-bold ${profit > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {numericStake > 0 ? ((profit / numericStake) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Place Bet Button */}
            <button
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg hover:shadow-blue-500/20 disabled:shadow-none"
              disabled={legs.length < 2 || numericStake <= 0}
            >
              {legs.length < 2 ? `Tambahkan ${2 - legs.length} leg lagi` : 'Place Parlay Bet'}
            </button>

            {/* Disclaimer */}
            <p className="text-xs text-center text-slate-500 pt-4">
              Simulasi edukasi. Pastikan Anda mematuhi hukum perjudian yang berlaku di wilayah Anda.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}