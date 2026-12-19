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
  const liveTeamSlots = new Set<number>();
  for (const m of detail.matches) {
    if (
      m.status === 'first_half' ||
      m.status === 'halftime' ||
      m.status === 'second_half'
    ) {
      liveTeamSlots.add(Number(m.home_slot));
      liveTeamSlots.add(Number(m.away_slot));
    }
  }

  return (
    <section className="space-y-3 animate-fade-up">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-orange-500" />
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-800">
            Tabla de Posiciones
          </h2>
        </div>
        <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full">
          {playedMatches}/{detail.matches.length} finalizados
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[430px]">
            <thead>
              <tr className="bg-[#0b1117] text-[10px] font-extrabold text-slate-300 uppercase tracking-wider">
                <th className="py-3.5 pl-3.5 pr-2 text-center w-10 sticky left-0 bg-[#0b1117] z-10">
                  #
                </th>
                <th className="py-3.5 px-2 sticky left-10 bg-[#0b1117] z-10">
                  Equipo
                </th>
                <th className="py-3.5 px-2 text-center">PJ</th>
                <th className="py-3.5 px-2 text-center">G</th>
                <th className="py-3.5 px-2 text-center">E</th>
                <th className="py-3.5 px-2 text-center">P</th>
                <th className="py-3.5 px-2 text-center">DG</th>
                <th className="py-3.5 pl-2 pr-4 text-center text-orange-400">
                  Pts
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {detail.standings.map((row, idx) => {
                const label =
                  bolilloMode || !row.realName
                    ? row.placeholderName
                    : row.realName;
                const isFirst = idx === 0 && row.played > 0;
                const isLive = liveTeamSlots.has(row.slotNumber);
                const rowBg = isFirst ? 'bg-orange-50/50' : 'bg-white';

                return (
                  <tr
                    key={row.slotNumber}
                    className={`${rowBg} hover:bg-orange-50/40 transition-colors animate-fade-up`}
                    style={{ animationDelay: `${Math.min(idx * 40, 280)}ms` }}
                  >
                    <td
                      className={`py-3.5 pl-3.5 pr-2 text-center font-display font-extrabold sticky left-0 z-10 ${rowBg}`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                          idx === 0
                            ? 'bg-gradient-to-br from-orange-500 to-amber-500 text-slate-950 shadow-xs'
                            : idx === 1
                              ? 'bg-slate-200 text-slate-800'
                              : idx === 2
                                ? 'bg-amber-100 text-amber-800'
                                : 'text-slate-400'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td
                      className={`py-3.5 px-2 sticky left-10 z-10 max-w-[175px] ${rowBg}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="font-bold text-slate-900 truncate">
                          {label}
                        </span>
                        {isLive && (
                          <span
                            title="Jugando ahora"
                            className="h-2 w-2 rounded-full bg-orange-500 animate-ping shrink-0"
                          />
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-slate-600 font-medium">
                      {row.played}
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-slate-800 font-bold">
                      {row.won}
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-slate-500">
                      {row.drawn}
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums text-slate-500">
                      {row.lost}
                    </td>
                    <td className="py-3.5 px-2 text-center tabular-nums font-semibold text-slate-700">
                      {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                    </td>
                    <td className="py-3.5 pl-2 pr-4 text-center font-display tabular-nums font-extrabold text-orange-600 text-base">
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
