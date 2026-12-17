import { useEffect, useState } from 'react';
import { Loader2, Save, Users } from 'lucide-react';
import type { TeamSlot, TournamentDetail } from '../types/tournament';

interface TeamsDrawViewProps {
  detail: TournamentDetail;
  isAdmin: boolean;
  onSaveTeams: (
    teams: Array<{
      slotNumber: number;
      realName: string | null;
      delegation: string;
      color: string;
    }>,
  ) => Promise<void>;
}

export default function TeamsDrawView({
  detail,
  isAdmin,
  onSaveTeams,
}: TeamsDrawViewProps) {
  const [drafts, setDrafts] = useState<TeamSlot[]>(detail.teamSlots);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDrafts(detail.teamSlots);
  }, [detail.teamSlots]);

  const updateSlot = (
    slotNumber: number,
    field: 'real_name' | 'delegation' | 'color',
    value: string,
  ) => {
    setDrafts((prev) =>
      prev.map((s) =>
        Number(s.slot_number) === slotNumber ? { ...s, [field]: value } : s,
      ),
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveTeams(
        drafts.map((d) => ({
          slotNumber: Number(d.slot_number),
          realName: d.real_name ? d.real_name.trim() : null,
          delegation: d.delegation || '',
          color: d.color || '#2563eb',
        })),
      );
    } finally {
      setSaving(false);
    }
  };

  const assignedCount = drafts.filter(
    (d) => d.real_name && d.real_name.trim().length > 0,
  ).length;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Sorteo de Bolillos y Equipos Inscritos
              </h2>
              <p className="text-xs text-slate-500">
                {assignedCount} de {drafts.length} bolillos asignados a equipos
                reales. Mientras estén vacíos, el fixture muestra &quot;Equipo
                1&quot;, &quot;Equipo 2&quot;, etc.
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar asignación del sorteo
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {drafts.map((slot) => (
            <div
              key={slot.slot_number}
              className="rounded-xl border border-slate-200 p-4 flex items-center gap-4 bg-slate-50/60"
            >
              <div
                className="h-11 w-11 rounded-xl text-white font-bold flex items-center justify-center shrink-0 shadow-xs text-sm"
                style={{ backgroundColor: slot.color || '#2563eb' }}
              >
                #{slot.slot_number}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Bolillo · {slot.placeholder_name}
                  </span>
                  {isAdmin && (
                    <input
                      type="color"
                      value={slot.color || '#2563eb'}
                      onChange={(e) =>
                        updateSlot(
                          Number(slot.slot_number),
                          'color',
                          e.target.value,
                        )
                      }
                      title="Color del equipo"
                      className="h-6 w-8 rounded border border-slate-200 cursor-pointer"
                    />
                  )}
                </div>

                {isAdmin ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={100}
                      value={slot.real_name || ''}
                      onChange={(e) =>
                        updateSlot(
                          Number(slot.slot_number),
                          'real_name',
                          e.target.value,
                        )
                      }
                      placeholder="Nombre del equipo real..."
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <input
                      type="text"
                      maxLength={100}
                      value={slot.delegation || ''}
                      onChange={(e) =>
                        updateSlot(
                          Number(slot.slot_number),
                          'delegation',
                          e.target.value,
                        )
                      }
                      placeholder="Delegación / Club (opcional)"
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                ) : (
                  <div>
                    <p className="font-bold text-slate-900 text-sm">
                      {slot.real_name || 'Pendiente de sorteo'}
                    </p>
                    {slot.delegation && (
                      <p className="text-xs text-slate-500">{slot.delegation}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
