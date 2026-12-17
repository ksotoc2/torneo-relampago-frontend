import { Trophy } from 'lucide-react';
import type { TournamentDetail } from '../types/tournament';

interface StandingsViewProps {
  detail: TournamentDetail;
  bolilloMode: boolean;
}

export default function StandingsView({
  detail,
  bolilloMode,
}: StandingsViewProps) {
  const playedMatches = detail.matches.filter((m) => m.status === 'played').length;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 shrink-0">
          <Trophy className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Tabla de Posiciones
          </h2>
          <p className="text-xs text-slate-500">
            {playedMatches}/{detail.matches.length} jugados · G:{' '}
            {detail.tournament.win_points} · E: {detail.tournament.draw_points}{' '}
            · P: {detail.tournament.loss_points}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[500px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] sm:text-xs font-semibold text-slate-500 uppercase">
              <th className="py-3 pl-3 pr-2 text-center w-10 sticky left-0 bg-slate-50 z-10">
                #
              </th>
              <th className="py-3 px-2.5 sticky left-10 bg-slate-50 z-10">
                Equipo
              </th>
              <th className="py-3 px-2 text-center">PJ</th>
              <th className="py-3 px-2 text-center">PG</th>
              <th className="py-3 px-2 text-center">PE</th>
              <th className="py-3 px-2 text-center">PP</th>
              <th className="py-3 px-2 text-center">GF</th>
              <th className="py-3 px-2 text-center">GC</th>
              <th className="py-3 px-2 text-center">DG</th>
              <th className="py-3 px-3 text-center">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {detail.standings.map((row, idx) => {
              const label =
                bolilloMode || !row.realName
                  ? row.placeholderName
                  : row.realName;
              const isLeader = idx === 0 && row.played > 0;
              const rowBg = isLeader ? 'bg-amber-50/40' : 'bg-white';
              return (
                <tr key={row.slotNumber} className={rowBg}>
                  <td
                    className={`py-3 pl-3 pr-2 text-center font-bold sticky left-0 z-10 ${rowBg}`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                        idx === 0
                          ? 'bg-amber-100 text-amber-800'
                          : idx === 1
                            ? 'bg-slate-200 text-slate-800'
                            : idx === 2
                              ? 'bg-orange-100 text-orange-800'
                              : 'text-slate-500'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </td>
                  <td
                    className={`py-3 px-2.5 sticky left-10 z-10 ${rowBg} max-w-[160px]`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {label}
                        </p>
                        {!bolilloMode && row.realName && (
                          <p className="text-[10px] text-slate-400">
                            {row.placeholderName}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center tabular-nums text-slate-700">
                    {row.played}
                  </td>
                  <td className="py-3 px-2 text-center tabular-nums text-emerald-700 font-semibold">
                    {row.won}
                  </td>
                  <td className="py-3 px-2 text-center tabular-nums text-slate-600">
                    {row.drawn}
                  </td>
                  <td className="py-3 px-2 text-center tabular-nums text-red-600">
                    {row.lost}
                  </td>
                  <td className="py-3 px-2 text-center tabular-nums text-slate-600">
                    {row.goalsFor}
                  </td>
                  <td className="py-3 px-2 text-center tabular-nums text-slate-600">
                    {row.goalsAgainst}
                  </td>
                  <td className="py-3 px-2 text-center tabular-nums font-medium text-slate-700">
                    {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                  </td>
                  <td className="py-3 px-3 text-center tabular-nums font-extrabold text-indigo-700 text-sm sm:text-base">
                    {row.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
