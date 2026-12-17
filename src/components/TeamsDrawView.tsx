import { useEffect, useState } from 'react';
import { Loader2, Save, UserCheck, Users } from 'lucide-react';
import type { TeamSlot, TournamentDetail } from '../types/tournament';

interface TeamsDrawViewProps {
  detail: TournamentDetail;
  isAdmin: boolean;
  onSaveTeams: (
    teams: Array<{
      slotNumber: number;
      realName: string | null;
      delegateOne: string;
      delegateTwo: string;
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
    field: 'real_name' | 'delegate_one' | 'delegate_two' | 'color',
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
          delegateOne: (d.delegate_one || '').trim(),
          delegateTwo: (d.delegate_two || '').trim(),
          color: d.color || '#10b981',
        })),
      );
    } finally {
      setSaving(false);
    }
  };

  if (drafts.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200/80 p-8 text-center space-y-2">
        <Users className="h-9 w-9 text-stone-300 mx-auto" />
        <h2 className="font-display text-base font-bold text-[#0b1117]">
          Aún no hay un fixture oficial seleccionado
        </h2>
        <p className="text-xs text-stone-500 max-w-sm mx-auto">
          Primero fija tus opciones de fixture en la pestaña{' '}
          <strong>Fixture</strong> y selecciona la opción definitiva según la
          cantidad de equipos inscritos para habilitar el sorteo de bolillos.
        </p>
      </div>
    );
  }

  const assignedCount = drafts.filter(
    (d) => d.real_name && d.real_name.trim().length > 0,
  ).length;

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0b1117]">
                Equipos y Delegados (Sorteo)
              </h2>
              <p className="text-xs text-stone-500">
                {assignedCount} de {drafts.length} bolillos asignados · Registra
                el equipo y sus dos delegados.
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b1117] active:bg-stone-800 text-white text-xs sm:text-sm font-bold shadow-xs disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4 text-emerald-400" />
              )}
              Guardar equipos y delegados
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {drafts.map((slot) => (
            <div
              key={slot.slot_number}
              className="rounded-2xl border border-stone-200/90 p-4 bg-stone-50/60 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-9 w-9 rounded-xl text-white font-display font-bold flex items-center justify-center shrink-0 text-sm"
                    style={{ backgroundColor: slot.color || '#10b981' }}
                  >
                    #{slot.slot_number}
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Bolillo · {slot.placeholder_name}
                  </span>
                </div>

                {isAdmin && (
                  <input
                    type="color"
                    value={slot.color || '#10b981'}
                    onChange={(e) =>
                      updateSlot(
                        Number(slot.slot_number),
                        'color',
                        e.target.value,
                      )
                    }
                    title="Color del equipo"
                    className="h-7 w-9 rounded-lg border border-stone-200 cursor-pointer"
                  />
                )}
              </div>

              {isAdmin ? (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Nombre del equipo
                    </label>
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
                      placeholder="Ej. Club Deportivo Bolívar"
                      className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Delegado 1
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={slot.delegate_one || ''}
                        onChange={(e) =>
                          updateSlot(
                            Number(slot.slot_number),
                            'delegate_one',
                            e.target.value,
                          )
                        }
                        placeholder="Nombre delegado 1"
                        className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                        Delegado 2
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={slot.delegate_two || ''}
                        onChange={(e) =>
                          updateSlot(
                            Number(slot.slot_number),
                            'delegate_two',
                            e.target.value,
                          )
                        }
                        placeholder="Nombre delegado 2"
                        className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="font-bold text-[#0b1117] text-sm">
                    {slot.real_name || 'Pendiente de sorteo'}
                  </p>
                  {(slot.delegate_one || slot.delegate_two) && (
                    <div className="flex flex-wrap gap-2 text-xs text-stone-500 pt-0.5">
                      {slot.delegate_one && (
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                          {slot.delegate_one}
                        </span>
                      )}
                      {slot.delegate_two && (
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                          {slot.delegate_two}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
