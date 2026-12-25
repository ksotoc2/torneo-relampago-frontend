import { FileDown, Printer, Trophy } from 'lucide-react';
import { exportStandingsToPdf } from '../lib/fixturePdf';
import type { TournamentDetail } from '../types/tournament';

interface StandingsViewProps {
  detail: TournamentDetail;
  bolilloMode: boolean;
  isAdmin: boolean;
}

const LEGEND_ITEMS: Array<{ code: string; label: string }> = [
  { code: 'PJ', label: 'Partidos Jugados' },
  { code: 'V', label: 'Victorias' },
  { code: 'D', label: 'Derrotas' },
  { code: 'E', label: 'Empates' },
  { code: 'PS', label: 'Partidos Suspendidos' },
  { code: 'GF', label: 'Goles a Favor' },
  { code: 'GC', label: 'Goles en Contra' },
  { code: 'DG', label: 'Diferencia de Gol' },
];

export default function StandingsView({
  detail,
  bolilloMode,
  isAdmin,
}: StandingsViewProps) {
  const finishedMatches = detail.matches.filter(
    (m) => m.status === 'played' || m.status === 'suspended',
  ).length;

  return (
    <section className="space-y-3 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-orange-500" />
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-800">
            Tabla de Posiciones
          </h2>
          <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full">
            {finishedMatches}/{detail.matches.length} jugados
          </span>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-1.5 no-print">
            <button
              type="button"
              onClick={() => exportStandingsToPdf(detail, bolilloMode)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-[11px] font-extrabold shadow-xs active:scale-95 transition-transform"
            >
              <FileDown className="h-3.5 w-3.5" />
              PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[11px] font-bold shadow-xs active:scale-95 transition-transform"
            >
              <Printer className="h-3.5 w-3.5 text-orange-500" />
              Imprimir
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[560px]">
            <thead>
              <tr className="bg-[#0b1117] text-[10px] font-extrabold text-slate-300 uppercase tracking-wider">
                <th className="py-3.5 pl-3.5 pr-2 text-center w-10 sticky left-0 bg-[#0b1117] z-10">
                  #
                </th>
                <th className="py-3.5 px-2 sticky left-10 bg-[#0b1117] z-10">
                  Equipo
                </th>
                <th className="py-3.5 px-1.5 text-center" title="Partidos Jugados">
                  PJ
                </th>
                <th className="py-3.5 px-1.5 text-center" title="Victorias">
                  V
                </th>
                <th className="py-3.5 px-1.5 text-center" title="Derrotas">
                  D
                </th>
                <th className="py-3.5 px-1.5 text-center" title="Empates">
                  E
                </th>
                <th
                  className="py-3.5 px-1.5 text-center text-red-300"
                  title="Partidos Suspendidos"
                >
                  PS
                </th>
                <th className="py-3.5 px-1.5 text-center" title="Goles a Favor">
                  GF
                </th>
                <th className="py-3.5 px-1.5 text-center" title="Goles en Contra">
                  GC
                </th>
                <th className="py-3.5 px-1.5 text-center" title="Diferencia de Gol">
                  DG
                </th>
                <th
                  className="py-3.5 pl-2 pr-3.5 text-center text-orange-400 sticky right-0 bg-[#0b1117] z-10 border-l border-white/10"
                  title="Puntos"
                >
                  Puntos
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
                const rowBg = isFirst ? 'bg-orange-50' : 'bg-white';
                const suspended = Number(row.suspended ?? 0);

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
                      className={`py-3.5 px-2 sticky left-10 z-10 max-w-[135px] sm:max-w-[165px] ${rowBg}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="font-bold text-slate-900 truncate">
                          {label}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-1.5 text-center tabular-nums text-slate-600 font-medium">
                      {row.played}
                    </td>
                    <td className="py-3.5 px-1.5 text-center tabular-nums text-slate-800 font-bold">
                      {row.won}
                    </td>
                    <td className="py-3.5 px-1.5 text-center tabular-nums text-slate-500">
                      {row.lost}
                    </td>
                    <td className="py-3.5 px-1.5 text-center tabular-nums text-slate-500">
                      {row.drawn}
                    </td>
                    <td className="py-3.5 px-1.5 text-center tabular-nums">
                      {suspended > 0 ? (
                        <span className="inline-flex items-center justify-center min-w-[20px] px-1.5 py-0.5 rounded-md bg-red-100 text-red-700 font-bold text-xs">
                          {suspended}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-1.5 text-center tabular-nums text-slate-600">
                      {row.goalsFor}
                    </td>
                    <td className="py-3.5 px-1.5 text-center tabular-nums text-slate-600">
                      {row.goalsAgainst}
                    </td>
                    <td className="py-3.5 px-1.5 text-center tabular-nums font-semibold text-slate-700">
                      {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                    </td>
                    <td
                      className={`py-3.5 pl-2 pr-3.5 text-center font-display tabular-nums font-extrabold text-orange-600 text-base sticky right-0 z-10 border-l border-slate-100 ${rowBg}`}
                    >
                      {row.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend explaining each abbreviation */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 shadow-xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
          {LEGEND_ITEMS.map((item) => (
            <div key={item.code} className="flex items-center gap-1.5 min-w-0">
              <span className="font-display font-extrabold text-slate-900 shrink-0">
                {item.code}
              </span>
              <span className="text-slate-400">→</span>
              <span className="truncate">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
