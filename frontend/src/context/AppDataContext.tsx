import React, { createContext, useContext, useState } from 'react';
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

const INITIAL_JOBS: JobVacancy[] = [
  {
    id: 'vac-1',
    titulo: 'Desarrollador Full Stack Senior (React / Node.js)',
    empresa: 'NexaFlow Costa Rica',
    area: 'Ingeniería de Software',
    ubicacion: 'San José',
    modalidad: 'Híbrido',
    salarioMinCrc: 1850000,
    salarioMaxCrc: 2450000,
    estado: 'Activa',
    descripcion:
      'Buscamos especialista en arquitectura web moderna con React, TypeScript, Node.js y PostgreSQL para liderar módulos críticos de talento e IA.',
    requisitos: ['React 18 & TypeScript', 'Node.js & Express', 'PostgreSQL', 'Inglés B2+'],
    publicadaHace: 'Hace 2 días',
  },
  {
    id: 'vac-2',
    titulo: 'Ingeniero de Datos & Automatización (Python / n8n)',
    empresa: 'FinTech Pacífico CR',
    area: 'Datos e IA',
    ubicacion: 'Heredia',
    modalidad: 'Remoto',
    salarioMinCrc: 1600000,
    salarioMaxCrc: 2100000,
    estado: 'Activa',
    descripcion:
      'Diseña flujos ETL, integraciones con APIs gubernamentales (BCCR, Hacienda) y pipelines de analítica predictiva.',
    requisitos: ['Python', 'SQL Avanzado', 'n8n / Webhooks', 'APIs REST'],
    publicadaHace: 'Hace 4 días',
  },
  {
    id: 'vac-3',
    titulo: 'Diseñador UX/UI Producto Digital',
    empresa: 'TicoCloud Labs',
    area: 'Diseño y Producto',
    ubicacion: 'Escazú, San José',
    modalidad: 'Híbrido',
    salarioMinCrc: 1300000,
    salarioMaxCrc: 1750000,
    estado: 'Activa',
    descripcion:
      'Crea sistemas de diseño accesibles, prototipos interactivos en Figma y pruebas de usabilidad móvil.',
    requisitos: ['Figma', 'Design Systems', 'Accesibilidad WCAG', 'Tailwind CSS'],
    publicadaHace: 'Hace 5 días',
  },
  {
    id: 'vac-4',
    titulo: 'Especialista en Ciberseguridad & Cumplimiento',
    empresa: 'Banca Digital Central',
    area: 'Seguridad Informática',
    ubicacion: 'Cartago',
    modalidad: 'Presencial',
    salarioMinCrc: 2000000,
    salarioMaxCrc: 2700000,
    estado: 'Pausada',
    descripcion:
      'Responsable de auditorías OWASP, gestión de identidad JWT/OAuth2 y cumplimiento de la Ley N.º 8968.',
    requisitos: ['OWASP Top 10', 'ISO 27001', 'Ley N.º 8968', 'Linux'],
    publicadaHace: 'Hace 1 semana',
  },
];

const INITIAL_APPLICATIONS: CandidateApplication[] = [
  {
    id: 'post-1',
    vacanteId: 'vac-1',
    vacanteTitulo: 'Desarrollador Full Stack Senior (React / Node.js)',
    empresa: 'NexaFlow Costa Rica',
    etapa: 'Entrevista',
    fechaPostulacion: '2026-12-01',
    compatibilidadIa: 92,
    cvNombreArchivo: 'CV_Sofia_Mora_2026.pdf',
    cvTamanoKb: 420,
  },
  {
    id: 'post-2',
    vacanteId: 'vac-2',
    vacanteTitulo: 'Ingeniero de Datos & Automatización (Python / n8n)',
    empresa: 'FinTech Pacífico CR',
    etapa: 'Preselección',
    fechaPostulacion: '2026-12-02',
    compatibilidadIa: 84,
    cvNombreArchivo: 'CV_Sofia_Mora_2026.pdf',
    cvTamanoKb: 420,
  },
];

const INITIAL_INTERVIEWS: InterviewItem[] = [
  {
    id: 'int-1',
    diaSemana: 'Lunes',
    fecha: '2026-12-07',
    hora: '10:00 AM',
    candidatoNombre: 'Sofía Mora Jiménez',
    vacanteTitulo: 'Desarrollador Full Stack Senior (React / Node.js)',
    entrevistador: 'Kendall Hernández',
    enlaceSala: 'https://meet.google.com/nexaflow-tech-01',
    estado: 'Confirmada',
  },
  {
    id: 'int-2',
    diaSemana: 'Miércoles',
    fecha: '2026-12-09',
    hora: '02:30 PM',
    candidatoNombre: 'Sofía Mora Jiménez',
    vacanteTitulo: 'Ingeniero de Datos & Automatización (Python / n8n)',
    entrevistador: 'Mariana Solís',
    enlaceSala: 'https://meet.google.com/nexaflow-data-02',
    estado: 'Pendiente',
  },
  {
    id: 'int-3',
    diaSemana: 'Viernes',
    fecha: '2026-12-11',
    hora: '09:00 AM',
    candidatoNombre: 'Carlos Araya Vega',
    vacanteTitulo: 'Desarrollador Full Stack Senior (React / Node.js)',
    entrevistador: 'Kendall Hernández',
    enlaceSala: 'https://meet.google.com/nexaflow-final-03',
    estado: 'Confirmada',
  },
];

const INITIAL_EVALUATIONS: TechEvaluation[] = [
  {
    id: 'eval-1',
    titulo: 'Evaluación Técnica React, TypeScript & Seguridad Web',
    puesto: 'Desarrollador Full Stack Senior',
    nivel: 'Senior',
    tiempoMinutos: 15,
    estado: 'Pendiente',
    origen: 'IA',
    preguntas: [
      {
        id: 1,
        tema: 'Seguridad SQL',
        enunciado: '¿Cuál es la práctica recomendada en Node.js con pg para prevenir inyección SQL?',
        opciones: {
          A: 'Concatenar strings con template literals',
          B: 'Usar consultas SQL parametrizadas ($1, $2)',
          C: 'Convertir los parámetros a Base64',
          D: 'Desactivar las restricciones de claves foráneas',
        },
        respuestaCorrecta: 'B',
        explicacion: 'Las consultas parametrizadas separan el código SQL de los datos del usuario.',
      },
      {
        id: 2,
        tema: 'React & Rendimiento',
        enunciado: '¿Qué hook permite memorizar una función para evitar recrearla en cada render?',
        opciones: {
          A: 'useEffect',
          B: 'useState',
          C: 'useCallback',
          D: 'useId',
        },
        respuestaCorrecta: 'C',
        explicacion: 'useCallback devuelve una versión memorizada de la función callback.',
      },
      {
        id: 3,
        tema: 'Autenticación JWT',
        enunciado: '¿Qué código HTTP debe devolver una API REST cuando un token JWT ha expirado?',
        opciones: {
          A: '200 OK',
          B: '401 Unauthorized',
          C: '404 Not Found',
          D: '500 Internal Server Error',
        },
        respuestaCorrecta: 'B',
        explicacion: '401 Unauthorized indica que la credencial es inválida o ha caducado.',
      },
    ],
  },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    conversacionId: 'conv-1',
    remitente: 'reclutador',
    nombreRemitente: 'Kendall Hernández (NexaFlow CR)',
    contenido:
      '¡Hola Sofía! Revisamos tu perfil para Full Stack Senior y tu compatibilidad fue de 92%. ¿Te funciona la entrevista del lunes a las 10:00 AM?',
    hora: '09:15 AM',
  },
  {
    id: 'msg-2',
    conversacionId: 'conv-1',
    remitente: 'candidato',
    nombreRemitente: 'Sofía Mora',
    contenido: '¡Hola Kendall! Muchas gracias, sí me funciona perfecto el lunes a las 10:00 AM.',
    hora: '09:22 AM',
  },
];

const INITIAL_CANDIDATES: CandidateProfileRow[] = [
  {
    id: 'cand-1',
    nombre: 'Sofía Mora Jiménez',
    correo: 'sofia.mora@nexaflow.cr',
    puestoObjetivo: 'Desarrollador Full Stack Senior',
    vacanteId: 'vac-1',
    vacanteTitulo: 'Desarrollador Full Stack Senior (React / Node.js)',
    ubicacion: 'Heredia, CR',
    compatibilidadIa: 92,
    etapa: 'Entrevista',
    habilidades: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Tailwind CSS'],
    cvTexto:
      'Ingeniera en Sistemas con 5 años en React, TypeScript, Node.js, Express y PostgreSQL. Experiencia en arquitectura por capas, JWT y cumplimiento de seguridad.',
  },
  {
    id: 'cand-2',
    nombre: 'Carlos Araya Vega',
    correo: 'carlos.araya@correo.cr',
    puestoObjetivo: 'Desarrollador Full Stack Senior',
    vacanteId: 'vac-1',
    vacanteTitulo: 'Desarrollador Full Stack Senior (React / Node.js)',
    ubicacion: 'San José, CR',
    compatibilidadIa: 85,
    etapa: 'Preselección',
    habilidades: ['Node.js', 'Express', 'Docker', 'PostgreSQL', 'React'],
    cvTexto:
      'Desarrollador Backend y Full Stack con 4 años construyendo APIs REST en Node.js y bases de datos PostgreSQL de alto volumen.',
  },
  {
    id: 'cand-3',
    nombre: 'Valeria Rojas Castro',
    correo: 'valeria.rojas@correo.cr',
    puestoObjetivo: 'Ingeniero de Datos & Automatización',
    vacanteId: 'vac-2',
    vacanteTitulo: 'Ingeniero de Datos & Automatización (Python / n8n)',
    ubicacion: 'Alajuela, CR',
    compatibilidadIa: 89,
    etapa: 'Oferta',
    habilidades: ['Python', 'n8n', 'PostgreSQL', 'Power BI', 'APIs REST'],
    cvTexto:
      'Especialista en automatización de procesos con n8n, integración BCCR/Hacienda y analítica de datos en Python.',
  },
  {
    id: 'cand-4',
    nombre: 'Diego Quesada Brenes',
    correo: 'diego.quesada@correo.cr',
    puestoObjetivo: 'Diseñador UX/UI Producto Digital',
    vacanteId: 'vac-3',
    vacanteTitulo: 'Diseñador UX/UI Producto Digital',
    ubicacion: 'Cartago, CR',
    compatibilidadIa: 78,
    etapa: 'Postulados',
    habilidades: ['Figma', 'Tailwind CSS', 'Design Systems', 'Prototipado'],
    cvTexto:
      'Diseñador de producto enfocado en experiencias SaaS, diseño responsivo móvil y sistemas de componentes en Figma.',
  },
];

const INITIAL_LEGAL_AUDITS: LegalAuditEntry[] = [
  {
    id: 'aud-101',
    fecha: '2026-12-04 08:12',
    usuario: 'sofia.mora@nexaflow.cr',
    accion: 'ACEPTACION_LEY_8968',
    leyReferencia: 'Ley N.º 8968 (Costa Rica)',
    versionPolitica: 'v1.0-ley-8968',
    ip: '190.113.45.12',
  },
  {
    id: 'aud-102',
    fecha: '2026-12-03 16:40',
    usuario: 'carlos.araya@correo.cr',
    accion: 'ARCO_DESCARGA_EXPEDIENTE',
    leyReferencia: 'Ley N.º 8968 - Derechos ARCO',
    versionPolitica: 'v1.0-ley-8968',
    ip: '186.177.22.84',
  },
  {
    id: 'aud-103',
    fecha: '2026-12-02 11:05',
    usuario: 'kendall.hernandez@nexaflow.cr',
    accion: 'AUDITORIA_SESGOS_OFERTA',
    leyReferencia: 'Ley N.º 8968 & Código de Trabajo',
    versionPolitica: 'v1.0-ley-8968',
    ip: '190.113.45.10',
  },
];

const INITIAL_INTERNAL_USERS: InternalUserAccount[] = [
  {
    id: 'usr-1',
    nombre: 'Kendall Hernández',
    correo: 'kendall.hernandez@nexaflow.cr',
    rol: 'admin',
    departamento: 'Dirección de Talento & TI',
    activo: true,
  },
  {
    id: 'usr-2',
    nombre: 'Mariana Solís',
    correo: 'mariana.solis@nexaflow.cr',
    rol: 'reclutador',
    departamento: 'Atracción de Talento',
    activo: true,
  },
  {
    id: 'usr-3',
    nombre: 'Andrés Chacón',
    correo: 'andres.chacon@nexaflow.cr',
    rol: 'reclutador',
    departamento: 'People Analytics',
    activo: true,
  },
];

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
  const [jobs, setJobs] = useState<JobVacancy[]>(INITIAL_JOBS);
  const [savedJobIds, setSavedJobIds] = useState<string[]>(['vac-1', 'vac-3']);
  const [applications, setApplications] = useState<CandidateApplication[]>(INITIAL_APPLICATIONS);
  const [interviews, setInterviews] = useState<InterviewItem[]>(INITIAL_INTERVIEWS);
  const [evaluations, setEvaluations] = useState<TechEvaluation[]>(INITIAL_EVALUATIONS);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [candidates, setCandidates] = useState<CandidateProfileRow[]>(INITIAL_CANDIDATES);
  const [legalAudits, setLegalAudits] = useState<LegalAuditEntry[]>(INITIAL_LEGAL_AUDITS);
  const [internalUsers, setInternalUsers] = useState<InternalUserAccount[]>(INITIAL_INTERNAL_USERS);

  const toggleSaveJob = (jobId: string) => {
    setSavedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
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
    return true;
  };

  const uploadApplicationCv = (appId: string, file: File, dataUrl: string) => {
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
  };

  const addJob = (job: Omit<JobVacancy, 'id' | 'publicadaHace'>) => {
    setJobs((prev) => [
      { ...job, id: `vac-${Date.now()}`, publicadaHace: 'Recién publicada' },
      ...prev,
    ]);
  };

  const updateJobStatus = (jobId: string, estado: JobStatus) => {
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, estado } : j)));
  };

  const deleteJob = (jobId: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
  };

  const moveCandidateStage = (candidateId: string, etapa: KanbanStage) => {
    setCandidates((prev) => prev.map((c) => (c.id === candidateId ? { ...c, etapa } : c)));
  };

  const addInterview = (interview: Omit<InterviewItem, 'id'>) => {
    setInterviews((prev) => [...prev, { ...interview, id: `int-${Date.now()}` }]);
  };

  const updateInterviewStatus = (id: string, estado: InterviewItem['estado']) => {
    setInterviews((prev) => prev.map((i) => (i.id === id ? { ...i, estado } : i)));
  };

  const addEvaluation = (evaluation: Omit<TechEvaluation, 'id'>) => {
    setEvaluations((prev) => [{ ...evaluation, id: `eval-${Date.now()}` }, ...prev]);
  };

  const completeEvaluation = (id: string, score: number) => {
    setEvaluations((prev) =>
      prev.map((ev) => (ev.id === id ? { ...ev, estado: 'Completada', calificacion: score } : ev))
    );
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
  };

  const addLegalAudit = (entry: Omit<LegalAuditEntry, 'id' | 'fecha'>) => {
    const fecha = new Date().toISOString().replace('T', ' ').slice(0, 16);
    setLegalAudits((prev) => [{ ...entry, id: `aud-${Date.now()}`, fecha }, ...prev]);
  };

  const addInternalUser = (user: Omit<InternalUserAccount, 'id'>) => {
    setInternalUsers((prev) => [...prev, { ...user, id: `usr-${Date.now()}` }]);
  };

  const updateInternalUserRole = (id: string, rol: InternalUserAccount['rol']) => {
    setInternalUsers((prev) => prev.map((u) => (u.id === id ? { ...u, rol } : u)));
  };

  const toggleInternalUserActive = (id: string) => {
    setInternalUsers((prev) => prev.map((u) => (u.id === id ? { ...u, activo: !u.activo } : u)));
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
