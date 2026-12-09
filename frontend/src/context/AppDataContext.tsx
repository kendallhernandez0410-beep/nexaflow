import React, { createContext, useContext, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { useAuth } from './AuthContext';
import {
  CandidateApplication,
  CandidateProfileRow,
  ChatMessage,
  InternalUserAccount,
  InterviewItem,
  JobStatus,
  JobVacancy,
  KanbanStage,
  LegalAuditEntry,
  TechEvaluation,
} from '../types';

interface AppDataContextValue {
  jobs: JobVacancy[];
  savedJobIds: string[];
  applications: CandidateApplication[];
  interviews: InterviewItem[];
  evaluations: TechEvaluation[];
  messages: ChatMessage[];
  candidates: CandidateProfileRow[];
  legalAudits: LegalAuditEntry[];
  internalUsers: InternalUserAccount[];
  toggleSaveJob: (jobId: string) => void;
  applyToJob: (job: JobVacancy) => boolean;
  uploadApplicationCv: (appId: string, file: File, dataUrl: string) => void;
  addJob: (job: Omit<JobVacancy, 'id' | 'publicadaHace'>) => void;
  updateJobStatus: (jobId: string, estado: JobStatus) => void;
  deleteJob: (jobId: string) => void;
  moveCandidateStage: (candidateId: string, etapa: KanbanStage) => void;
  updateCandidateAiDiagnosis: (
    candidateId: string,
    patch: { compatibilidadIa: number; habilidades?: string[]; resumenAjuste?: string }
  ) => void;
  addInterview: (interview: Omit<InterviewItem, 'id'>) => void;
  updateInterviewStatus: (id: string, estado: InterviewItem['estado']) => void;
  addEvaluation: (evaluation: Omit<TechEvaluation, 'id'>) => void;
  completeEvaluation: (id: string, score: number) => void;
  sendMessage: (remitente: 'candidato' | 'reclutador', nombreRemitente: string, contenido: string) => void;
  addLegalAudit: (entry: Omit<LegalAuditEntry, 'id' | 'fecha'>) => void;
  addInternalUser: (user: Omit<InternalUserAccount, 'id'>) => void;
  updateInternalUserRole: (id: string, rol: InternalUserAccount['rol']) => void;
  toggleInternalUserActive: (id: string) => void;
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const isLiveApiSession = Boolean(token);

  const [jobs, setJobs] = useState<JobVacancy[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [interviews, setInterviews] = useState<InterviewItem[]>([]);
  const [evaluations, setEvaluations] = useState<TechEvaluation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [candidates, setCandidates] = useState<CandidateProfileRow[]>([]);
  const [legalAudits, setLegalAudits] = useState<LegalAuditEntry[]>([]);
  const [internalUsers, setInternalUsers] = useState<InternalUserAccount[]>([]);

  // Hidratación en vivo desde MySQL cuando existe una sesión JWT real
  useEffect(() => {
    if (!isLiveApiSession || !user) {
      setJobs([]);
      setSavedJobIds([]);
      setApplications([]);
      setInterviews([]);
      setEvaluations([]);
      setMessages([]);
      setCandidates([]);
      setLegalAudits([]);
      setInternalUsers([]);
      return;
    }
    let active = true;

    const toWeekday = (isoDate: string): InterviewItem['diaSemana'] => {
      const days: InterviewItem['diaSemana'][] = [
        'Lunes',
        'Lunes',
        'Martes',
        'Miércoles',
        'Jueves',
        'Viernes',
        'Viernes',
      ];
      const d = new Date(isoDate);
      return Number.isNaN(d.getTime()) ? 'Lunes' : days[d.getDay()] || 'Lunes';
    };

    const hydrateFromMySql = async () => {
      try {
        const [vacRes, intRes, evalRes, msgRes] = await Promise.allSettled([
          axiosClient.get('/vacantes'),
          axiosClient.get('/entrevistas'),
          axiosClient.get('/evaluaciones'),
          axiosClient.get('/mensajes'),
        ]);

        if (!active) return;

        if (vacRes.status === 'fulfilled' && Array.isArray(vacRes.value.data?.data)) {
          setJobs(
            vacRes.value.data.data.map((v: Record<string, unknown>) => ({
              id: String(v.id),
              titulo: String(v.titulo || ''),
              empresa: String(v.empresa || 'NexaFlow Costa Rica'),
              area: String(v.area || 'Tecnología'),
              ubicacion: String(v.ubicacion || 'Costa Rica'),
              modalidad: (v.modalidad as JobVacancy['modalidad']) || 'Híbrido',
              salarioMinCrc: Number(v.salario_min || 0),
              salarioMaxCrc: Number(v.salario_max || 0),
              estado: (v.estado as JobStatus) || 'Activa',
              descripcion: String(v.descripcion || ''),
              requisitos: [String(v.area || 'TI'), String(v.modalidad || 'Híbrido')],
              publicadaHace: 'En MySQL',
            }))
          );
        }

        if (intRes.status === 'fulfilled' && Array.isArray(intRes.value.data?.data)) {
          setInterviews(
            intRes.value.data.data.map((i: Record<string, unknown>) => {
              const dt = String(i.fecha_hora || '');
              const parsed = new Date(dt);
              return {
                id: String(i.id),
                diaSemana: toWeekday(dt),
                fecha: dt.slice(0, 10),
                hora: Number.isNaN(parsed.getTime())
                  ? '10:00 AM'
                  : parsed.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' }),
                candidatoNombre: String(i.candidato_nombre || 'Candidato'),
                vacanteTitulo: String(i.vacante_titulo || 'Vacante'),
                entrevistador: String(i.entrevistador || 'Reclutador'),
                enlaceSala: String(i.enlace_sala || 'https://meet.google.com/nexaflow-cr'),
                estado:
                  i.estado === 'Confirmada'
                    ? 'Confirmada'
                    : i.estado === 'Cancelada'
                      ? 'Reprogramada'
                      : 'Pendiente',
              };
            })
          );
        }

        if (evalRes.status === 'fulfilled' && Array.isArray(evalRes.value.data?.data)) {
          setEvaluations(
            evalRes.value.data.data.map((ev: Record<string, unknown>) => ({
              id: String(ev.id),
              titulo: String(ev.titulo || ''),
              puesto: String(ev.area || 'General'),
              nivel: 'Senior',
              tiempoMinutos: Number(ev.duracion_minutos || 20),
              estado: ev.estado === 'Completada' ? 'Completada' : 'Pendiente',
              calificacion:
                ev.calificacion !== null && ev.calificacion !== undefined
                  ? Number(ev.calificacion)
                  : undefined,
              origen: 'IA',
              preguntas: Array.isArray(ev.preguntas) ? ev.preguntas : [],
            }))
          );
        }

        if (msgRes.status === 'fulfilled' && Array.isArray(msgRes.value.data?.data)) {
          setMessages(
            msgRes.value.data.data.map((m: Record<string, unknown>) => ({
              id: String(m.id),
              conversacionId: String(m.id_postulacion || 'conv-1'),
              remitente: m.rol_remitente === 'candidato' ? 'candidato' : 'reclutador',
              nombreRemitente: String(m.nombre_remitente || 'Usuario'),
              contenido: String(m.contenido || ''),
              hora: m.fecha_envio
                ? new Date(String(m.fecha_envio)).toLocaleTimeString('es-CR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '',
            }))
          );
        }

        if (user.rol === 'candidato') {
          const [appsRes, savedRes] = await Promise.allSettled([
            axiosClient.get('/postulaciones/mias'),
            axiosClient.get('/vacantes-guardadas'),
          ]);
          if (!active) return;

          if (appsRes.status === 'fulfilled' && Array.isArray(appsRes.value.data?.data)) {
            setApplications(
              appsRes.value.data.data.map((a: Record<string, unknown>) => ({
                id: String(a.id),
                vacanteId: String(a.vacante_id),
                vacanteTitulo: String(a.vacante_titulo || ''),
                empresa: String(a.empresa || 'NexaFlow CR'),
                etapa: (a.etapa as KanbanStage) || 'Postulados',
                fechaPostulacion: String(a.fecha_postulacion || ''),
                compatibilidadIa: Number(a.compatibilidad_ia || 80),
                cvNombreArchivo: a.url_cv_pdf ? String(a.url_cv_pdf).split('/').pop() : undefined,
              }))
            );
          }
          if (savedRes.status === 'fulfilled' && Array.isArray(savedRes.value.data?.data)) {
            setSavedJobIds(savedRes.value.data.data.map(String));
          }
        } else {
          const [candRes, auditRes, usersRes] = await Promise.allSettled([
            axiosClient.get('/candidatos'),
            axiosClient.get('/legal/auditoria'),
            axiosClient.get('/usuarios'),
          ]);
          if (!active) return;

          if (candRes.status === 'fulfilled' && Array.isArray(candRes.value.data?.data)) {
            setCandidates(
              candRes.value.data.data.map((c: Record<string, unknown>) => ({
                id: String(c.postulacion_id),
                nombre: String(c.nombre || ''),
                correo: String(c.correo || ''),
                telefono: c.telefono ? String(c.telefono) : undefined,
                puestoObjetivo: String(c.puesto_objetivo || ''),
                vacanteId: String(c.vacante_id),
                vacanteTitulo: String(c.vacante_titulo || ''),
                ubicacion: String(c.ubicacion || 'Costa Rica'),
                compatibilidadIa: Number(c.compatibilidad_ia || 80),
                etapa: (c.etapa as KanbanStage) || 'Postulados',
                habilidades: Array.isArray(c.habilidades) ? (c.habilidades as string[]) : [],
                cvTexto: String(c.cv_texto || ''),
                urlCvPdf: c.url_cv_pdf ? String(c.url_cv_pdf) : undefined,
                resumenAjuste: c.resumen_ajuste ? String(c.resumen_ajuste) : undefined,
              }))
            );
          }

          if (auditRes.status === 'fulfilled' && Array.isArray(auditRes.value.data?.data)) {
            setLegalAudits(
              auditRes.value.data.data.map((a: Record<string, unknown>) => ({
                id: String(a.id),
                fecha: String(a.fecha || ''),
                usuario: String(a.usuario || ''),
                accion: String(a.accion || ''),
                leyReferencia: 'Ley N.º 8968 (Costa Rica)',
                versionPolitica: 'v1.0-ley-8968',
                ip: String(a.ip || '127.0.0.1'),
              }))
            );
          }

          if (usersRes.status === 'fulfilled' && Array.isArray(usersRes.value.data?.data)) {
            setInternalUsers(
              usersRes.value.data.data.map((u: Record<string, unknown>) => ({
                id: String(u.id),
                nombre: String(u.nombre || ''),
                correo: String(u.correo || ''),
                rol: (u.rol as InternalUserAccount['rol']) || 'candidato',
                departamento: u.rol === 'candidato' ? 'Candidato Externo' : 'Equipo NexaFlow CR',
                activo: u.estado === 'activo',
              }))
            );
          }
        }
      } catch {
        // Si la API no responde, se mantienen listas vacías sin datos quemados
      }
    };

    hydrateFromMySql();
    return () => {
      active = false;
    };
  }, [isLiveApiSession, user]);

  const toggleSaveJob = (jobId: string) => {
    setSavedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
    if (isLiveApiSession && /^\d+$/.test(jobId)) {
      axiosClient.post(`/vacantes-guardadas/${jobId}`).catch(() => {});
    }
  };

  const applyToJob = (job: JobVacancy): boolean => {
    const already = applications.some((a) => a.vacanteId === job.id);
    if (already) return false;
    const next: CandidateApplication = {
      id: `post-${Date.now()}`,
      vacanteId: job.id,
      vacanteTitulo: job.titulo,
      empresa: job.empresa,
      etapa: 'Postulados',
      fechaPostulacion: new Date().toISOString().slice(0, 10),
      compatibilidadIa: Math.floor(78 + Math.random() * 18),
    };
    setApplications((prev) => [next, ...prev]);
    if (isLiveApiSession && /^\d+$/.test(job.id)) {
      axiosClient
        .post('/postulaciones', { id_vacante: Number(job.id), cvTexto: user?.cv_texto || '' })
        .catch(() => {});
    }
    return true;
  };

  const uploadApplicationCv = (appId: string, file: File, dataUrl: string) => {
    const targetApp = applications.find((a) => a.id === appId);
    setApplications((prev) =>
      prev.map((a) =>
        a.id === appId
          ? {
              ...a,
              cvNombreArchivo: file.name,
              cvTamanoKb: Math.max(1, Math.round(file.size / 1024)),
              cvDataUrl: dataUrl,
            }
          : a
      )
    );
    if (isLiveApiSession && targetApp && /^\d+$/.test(targetApp.vacanteId)) {
      const formData = new FormData();
      formData.append('id_vacante', targetApp.vacanteId);
      formData.append('cv', file);
      axiosClient
        .post('/postulaciones', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        .catch(() => {});
    }
  };

  const addJob = (job: Omit<JobVacancy, 'id' | 'publicadaHace'>) => {
    const tempId = `vac-${Date.now()}`;
    setJobs((prev) => [{ ...job, id: tempId, publicadaHace: 'Recién publicada' }, ...prev]);
    if (isLiveApiSession) {
      axiosClient
        .post('/vacantes', job)
        .then(({ data }) => {
          const createdId = String(data?.data?.id || tempId);
          setJobs((prev) => prev.map((j) => (j.id === tempId ? { ...j, id: createdId } : j)));
        })
        .catch(() => {});
    }
  };

  const updateJobStatus = (jobId: string, estado: JobStatus) => {
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, estado } : j)));
    if (isLiveApiSession && /^\d+$/.test(jobId)) {
      axiosClient.patch(`/vacantes/${jobId}/estado`, { estado }).catch(() => {});
    }
  };

  const deleteJob = (jobId: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
    if (isLiveApiSession && /^\d+$/.test(jobId)) {
      axiosClient.delete(`/vacantes/${jobId}`).catch(() => {});
    }
  };

  const moveCandidateStage = (candidateId: string, etapa: KanbanStage) => {
    setCandidates((prev) => prev.map((c) => (c.id === candidateId ? { ...c, etapa } : c)));
    if (isLiveApiSession && /^\d+$/.test(candidateId)) {
      axiosClient.patch(`/postulaciones/${candidateId}/etapa`, { etapa }).catch(() => {});
    }
  };

  const updateCandidateAiDiagnosis = (
    candidateId: string,
    patch: { compatibilidadIa: number; habilidades?: string[]; resumenAjuste?: string }
  ) => {
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === candidateId
          ? {
              ...c,
              compatibilidadIa: patch.compatibilidadIa,
              habilidades:
                patch.habilidades && patch.habilidades.length > 0
                  ? patch.habilidades
                  : c.habilidades,
              resumenAjuste: patch.resumenAjuste ?? c.resumenAjuste,
            }
          : c
      )
    );
  };

  const addInterview = (interview: Omit<InterviewItem, 'id'>) => {
    setInterviews((prev) => [...prev, { ...interview, id: `int-${Date.now()}` }]);
    if (isLiveApiSession) {
      axiosClient.post('/entrevistas', interview).catch(() => {});
    }
  };

  const updateInterviewStatus = (id: string, estado: InterviewItem['estado']) => {
    setInterviews((prev) => prev.map((i) => (i.id === id ? { ...i, estado } : i)));
    if (isLiveApiSession && /^\d+$/.test(id)) {
      axiosClient.patch(`/entrevistas/${id}/estado`, { estado }).catch(() => {});
    }
  };

  const addEvaluation = (evaluation: Omit<TechEvaluation, 'id'>) => {
    setEvaluations((prev) => [{ ...evaluation, id: `eval-${Date.now()}` }, ...prev]);
    if (isLiveApiSession) {
      axiosClient.post('/evaluaciones', evaluation).catch(() => {});
    }
  };

  const completeEvaluation = (id: string, score: number) => {
    setEvaluations((prev) =>
      prev.map((ev) => (ev.id === id ? { ...ev, estado: 'Completada', calificacion: score } : ev))
    );
    if (isLiveApiSession && /^\d+$/.test(id)) {
      axiosClient.post(`/evaluaciones/${id}/responder`, { puntajeObtenido: score }).catch(() => {});
    }
  };

  const sendMessage = (
    remitente: 'candidato' | 'reclutador',
    nombreRemitente: string,
    contenido: string
  ) => {
    const hora = new Date().toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        conversacionId: 'conv-1',
        remitente,
        nombreRemitente,
        contenido,
        hora,
      },
    ]);
    if (isLiveApiSession) {
      axiosClient.post('/mensajes', { contenido }).catch(() => {});
    }
  };

  const addLegalAudit = (entry: Omit<LegalAuditEntry, 'id' | 'fecha'>) => {
    const fecha = new Date().toISOString().replace('T', ' ').slice(0, 16);
    setLegalAudits((prev) => [{ ...entry, id: `aud-${Date.now()}`, fecha }, ...prev]);
  };

  const addInternalUser = (newUser: Omit<InternalUserAccount, 'id'>) => {
    setInternalUsers((prev) => [...prev, { ...newUser, id: `usr-${Date.now()}` }]);
  };

  const updateInternalUserRole = (id: string, rol: InternalUserAccount['rol']) => {
    setInternalUsers((prev) => prev.map((u) => (u.id === id ? { ...u, rol } : u)));
    if (isLiveApiSession && /^\d+$/.test(id)) {
      axiosClient.patch(`/usuarios/${id}/rol`, { rol }).catch(() => {});
    }
  };

  const toggleInternalUserActive = (id: string) => {
    const target = internalUsers.find((u) => u.id === id);
    const nextActive = target ? !target.activo : true;
    setInternalUsers((prev) => prev.map((u) => (u.id === id ? { ...u, activo: !u.activo } : u)));
    if (isLiveApiSession && /^\d+$/.test(id)) {
      axiosClient
        .patch(`/usuarios/${id}/estado`, { estado: nextActive ? 'activo' : 'inactivo' })
        .catch(() => {});
    }
  };

  return (
    <AppDataContext.Provider
      value={{
        jobs,
        savedJobIds,
        applications,
        interviews,
        evaluations,
        messages,
        candidates,
        legalAudits,
        internalUsers,
        toggleSaveJob,
        applyToJob,
        uploadApplicationCv,
        addJob,
        updateJobStatus,
        deleteJob,
        moveCandidateStage,
        updateCandidateAiDiagnosis,
        addInterview,
        updateInterviewStatus,
        addEvaluation,
        completeEvaluation,
        sendMessage,
        addLegalAudit,
        addInternalUser,
        updateInternalUserRole,
        toggleInternalUserActive,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
};

export const useAppData = () => {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData debe utilizarse dentro de AppDataProvider');
  }
  return ctx;
};
