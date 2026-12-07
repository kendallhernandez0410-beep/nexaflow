import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Calendar, ClipboardCheck, MessageSquare, Users, Check } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';

interface NotificationBellProps {
  portal: 'candidato' | 'reclutador';
}

interface NotificationItem {
  id: string;
  titulo: string;
  detalle: string;
  to: string;
  tipo: 'entrevista' | 'evaluacion' | 'mensaje' | 'postulacion';
}

const NotificationBell: React.FC<NotificationBellProps> = ({ portal }) => {
  const navigate = useNavigate();
  const { candidates, applications, interviews, evaluations, messages } = useAppData();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);

  const items = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = [];

    interviews
      .filter((i) => i.estado === 'Pendiente' || i.estado === 'Confirmada')
      .slice(0, 3)
      .forEach((i) => {
        list.push({
          id: `int-${i.id}`,
          titulo: `Entrevista: ${i.vacanteTitulo}`,
          detalle: `${i.diaSemana} ${i.fecha} · ${i.hora} (${i.estado})`,
          to: portal === 'candidato' ? '/entrevistas' : '/panel/entrevistas',
          tipo: 'entrevista',
        });
      });

    evaluations
      .filter((e) => e.estado === 'Pendiente')
      .slice(0, 2)
      .forEach((e) => {
        list.push({
          id: `eval-${e.id}`,
          titulo: `Evaluación pendiente: ${e.titulo}`,
          detalle: `${e.puesto} · Nivel ${e.nivel}`,
          to: portal === 'candidato' ? '/evaluaciones' : '/panel/evaluaciones',
          tipo: 'evaluacion',
        });
      });

    if (portal === 'reclutador') {
      candidates
        .filter((c) => c.etapa === 'Postulados')
        .slice(0, 2)
        .forEach((c) => {
          list.push({
            id: `cand-${c.id}`,
            titulo: `Nuevo postulante: ${c.nombre}`,
            detalle: `${c.vacanteTitulo} · Ajuste IA ${c.compatibilidadIa}%`,
            to: '/panel/candidatos',
            tipo: 'postulacion',
          });
        });
    } else {
      applications.slice(0, 2).forEach((app) => {
        list.push({
          id: `app-${app.id}`,
          titulo: `Estado de postulación: ${app.etapa}`,
          detalle: `${app.vacanteTitulo} (${app.empresa})`,
          to: '/mis-postulaciones',
          tipo: 'postulacion',
        });
      });
    }

    const recentMsg = messages[messages.length - 1];
    if (recentMsg) {
      list.push({
        id: `msg-${recentMsg.id}`,
        titulo: `Mensaje de ${recentMsg.nombreRemitente}`,
        detalle: recentMsg.contenido.slice(0, 60),
        to: portal === 'candidato' ? '/mensajes' : '/panel/mensajes',
        tipo: 'mensaje',
      });
    }

    return list;
  }, [candidates, evaluations, interviews, messages, applications, portal]);

  const unreadCount = items.filter((i) => !readIds.includes(i.id)).length;

  const markAllRead = () => {
    setReadIds(items.map((i) => i.id));
  };

  const renderIcon = (tipo: NotificationItem['tipo']) => {
    switch (tipo) {
      case 'entrevista':
        return <Calendar className="h-4 w-4 text-nexa-primary" />;
      case 'evaluacion':
        return <ClipboardCheck className="h-4 w-4 text-amber-600" />;
      case 'mensaje':
        return <MessageSquare className="h-4 w-4 text-emerald-600" />;
      default:
        return <Users className="h-4 w-4 text-indigo-600" />;
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-xl border border-indigo-100 bg-nexa-soft/70 p-2 text-nexa-deep transition-colors hover:bg-nexa-soft"
        aria-label="Notificaciones"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-nexa-primary px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-indigo-100 bg-white p-3 shadow-2xl shadow-indigo-950/10 z-50">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-extrabold text-nexa-deep">
              Notificaciones ({unreadCount})
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-nexa-primary hover:text-nexa-glow"
              >
                <Check className="h-3 w-3" /> Marcar leídas
              </button>
            )}
          </div>

          <div className="max-h-72 space-y-1.5 overflow-y-auto">
            {items.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No tienes notificaciones pendientes.
              </p>
            ) : (
              items.map((item) => {
                const isRead = readIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (!isRead) setReadIds((prev) => [...prev, item.id]);
                      setOpen(false);
                      navigate(item.to);
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-nexa-soft/60 ${
                      isRead ? 'opacity-65' : 'bg-indigo-50/40'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">{renderIcon(item.tipo)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-nexa-slate">
                        {item.titulo}
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">
                        {item.detalle}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
