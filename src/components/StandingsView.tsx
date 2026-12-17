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
    <section className="space-y-3">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-stone-800">
          Tabla de Posiciones
        </h2>
        <span className="text-[11px] font-medium text-stone-400">
          {playedMatches}/{detail.matches.length} jugados
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[440px]">
            <thead>
              <tr className="border-b border-stone-100 text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                <th className="py-3 pl-3.5 pr-2 text-center w-9 sticky left-0 bg-white z-10">
                  #
                </th>
                <th className="py-3 px-2 sticky left-9 bg-white z-10">
                  Equipo
                </th>
                <th className="py-3 px-2 text-center">PJ</th>
                <th className="py-3 px-2 text-center">G</th>
                <th className="py-3 px-2 text-center">E</th>
                <th className="py-3 px-2 text-center">P</th>
                <th className="py-3 px-2 text-center">DG</th>
                <th className="py-3 pl-2 pr-4 text-center text-[#0b1117]">
                  Pts
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {detail.standings.map((row, idx) => {
                const label =
                  bolilloMode || !row.realName
                    ? row.placeholderName
                    : row.realName;
                const isFirst = idx === 0 && row.played > 0;
                return (
                  <tr
                    key={row.slotNumber}
                    className={isFirst ? 'bg-emerald-50/40' : 'bg-white'}
                  >
                    <td
                      className={`py-3.5 pl-3.5 pr-2 text-center font-display font-bold sticky left-0 z-10 ${
                        isFirst ? 'bg-emerald-50/40' : 'bg-white'
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                          idx === 0
                            ? 'bg-[#0b1117] text-emerald-400'
                            : idx === 1
                              ? 'bg-stone-200 text-stone-700'
                              : idx === 2
                                ? 'bg-amber-100 text-amber-800'
                                : 'text-stone-400'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td
                      className={`py-3.5 px-2 sticky left-9 z-10 max-w-[170px] ${
                        isFirst ? 'bg-emerald-50/40' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="font-semibold text-[#0b1117] truncate">
                          {label}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-stone-600">
                      {row.played}
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-stone-700 font-medium">
                      {row.won}
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-stone-500">
                      {row.drawn}
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-stone-500">
                      {row.lost}
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-stone-600 font-medium">
                      {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                    </td>
                    <td className="py-3.5 pl-2 pr-4 text-center font-display tabular-nums font-bold text-[#0b1117] text-sm sm:text-base">
                      {row.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
