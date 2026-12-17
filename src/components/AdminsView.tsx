import { useCallback, useEffect, useState } from 'react';
import { Loader2, Shield, Trash2, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import type { AdminRecord } from '../types/tournament';

interface AdminsViewProps {
  currentUserEmail: string | null;
  onNotify: (msg: string) => void;
}

export default function AdminsView({
  currentUserEmail,
  onNotify,
}: AdminsViewProps) {
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listAdmins();
      setAdmins(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar administradores',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.addAdmin({ email: email.trim(), displayName: displayName.trim() });
      setEmail('');
      setDisplayName('');
      await loadAdmins();
      onNotify('Administrador agregado correctamente.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo agregar el administrador',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (admin: AdminRecord) => {
    setError(null);
    try {
      await api.removeAdmin(admin.id);
      await loadAdmins();
      onNotify(`Se quitó el acceso de administrador a ${admin.email}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo eliminar el administrador',
      );
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Administradores Autorizados
            </h2>
            <p className="text-xs text-slate-500">
              Solo las cuentas de Google listadas aquí pueden crear campeonatos,
              generar fixtures, asignar bolillos y registrar marcadores.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo@gmail.com"
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            maxLength={120}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Nombre (opcional)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Agregar
          </button>
        </form>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-2.5 rounded-xl">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {admins.map((a) => {
              const isSelf =
                currentUserEmail?.toLowerCase() === a.email.toLowerCase();
              return (
                <div
                  key={a.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 bg-white"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {a.email}{' '}
                      {isSelf && (
                        <span className="ml-1.5 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          Tú
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {a.display_name || 'Administrador'} · agregado por{' '}
                      {a.created_by}
                    </p>
                  </div>

                  {!isSelf && (
                    <button
                      onClick={() => handleRemove(a)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Quitar acceso de administrador"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
