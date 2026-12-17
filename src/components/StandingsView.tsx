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
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Tabla de Posiciones
            </h2>
            <p className="text-xs text-slate-500">
              {playedMatches} de {detail.matches.length} partidos finalizados ·
              Victoria {detail.tournament.win_points} pts · Empate{' '}
              {detail.tournament.draw_points} pt · Derrota{' '}
              {detail.tournament.loss_points} pts
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
              <th className="py-3.5 px-4 text-center w-14">Pos</th>
              <th className="py-3.5 px-4">Equipo</th>
              <th className="py-3.5 px-3 text-center">PJ</th>
              <th className="py-3.5 px-3 text-center">PG</th>
              <th className="py-3.5 px-3 text-center">PE</th>
              <th className="py-3.5 px-3 text-center">PP</th>
              <th className="py-3.5 px-3 text-center">GF</th>
              <th className="py-3.5 px-3 text-center">GC</th>
              <th className="py-3.5 px-3 text-center">DG</th>
              <th className="py-3.5 px-4 text-center">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {detail.standings.map((row, idx) => {
              const label =
                bolilloMode || !row.realName
                  ? row.placeholderName
                  : row.realName;
              const isLeader = idx === 0 && row.played > 0;
              return (
                <tr
                  key={row.slotNumber}
                  className={
                    isLeader
                      ? 'bg-amber-50/40 hover:bg-amber-50/70'
                      : 'hover:bg-slate-50/70'
                  }
                >
                  <td className="py-3.5 px-4 text-center font-bold">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs ${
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
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <div>
                        <p className="font-semibold text-slate-900">{label}</p>
                        {!bolilloMode && row.realName && (
                          <p className="text-[11px] text-slate-400">
                            {row.placeholderName}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center tabular-nums text-slate-700">
                    {row.played}
                  </td>
                  <td className="py-3.5 px-3 text-center tabular-nums text-emerald-700 font-medium">
                    {row.won}
                  </td>
                  <td className="py-3.5 px-3 text-center tabular-nums text-slate-600">
                    {row.drawn}
                  </td>
                  <td className="py-3.5 px-3 text-center tabular-nums text-red-600">
                    {row.lost}
                  </td>
                  <td className="py-3.5 px-3 text-center tabular-nums text-slate-600">
                    {row.goalsFor}
                  </td>
                  <td className="py-3.5 px-3 text-center tabular-nums text-slate-600">
                    {row.goalsAgainst}
                  </td>
                  <td className="py-3.5 px-3 text-center tabular-nums font-medium text-slate-700">
                    {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                  </td>
                  <td className="py-3.5 px-4 text-center tabular-nums font-extrabold text-indigo-700 text-base">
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
