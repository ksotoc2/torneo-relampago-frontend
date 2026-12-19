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
    <section className="space-y-2.5">
      <div className="flex items-baseline justify-between px-0.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
          Posiciones
        </h2>
        <span className="text-[11px] text-stone-400">
          {playedMatches}/{detail.matches.length} jugados
        </span>
      </div>

      <div className="bg-white rounded-xl border border-stone-200/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[420px]">
            <thead>
              <tr className="border-b border-stone-100 text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                <th className="py-3 pl-3.5 pr-2 text-center w-8 sticky left-0 bg-white z-10">
                  #
                </th>
                <th className="py-3 px-2 sticky left-8 bg-white z-10">
                  Equipo
                </th>
                <th className="py-3 px-2 text-center">PJ</th>
                <th className="py-3 px-2 text-center">G</th>
                <th className="py-3 px-2 text-center">E</th>
                <th className="py-3 px-2 text-center">P</th>
                <th className="py-3 px-2 text-center">DG</th>
                <th className="py-3 pl-2 pr-4 text-center text-stone-900">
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
                  <tr key={row.slotNumber} className="bg-white">
                    <td className="py-3 pl-3.5 pr-2 text-center font-display text-xs font-bold sticky left-0 z-10 bg-white">
                      <span
                        className={
                          isFirst ? 'text-orange-600' : 'text-stone-400'
                        }
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-3 px-2 sticky left-8 z-10 bg-white max-w-[170px]">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="font-medium text-stone-900 truncate">
                          {label}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center tabular-nums text-stone-500">
                      {row.played}
                    </td>
                    <td className="py-3 px-2 text-center tabular-nums text-stone-700">
                      {row.won}
                    </td>
                    <td className="py-3 px-2 text-center tabular-nums text-stone-400">
                      {row.drawn}
                    </td>
                    <td className="py-3 px-2 text-center tabular-nums text-stone-400">
                      {row.lost}
                    </td>
                    <td className="py-3 px-2 text-center tabular-nums text-stone-500">
                      {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                    </td>
                    <td className="py-3 pl-2 pr-4 text-center font-display tabular-nums font-bold text-stone-900">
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
