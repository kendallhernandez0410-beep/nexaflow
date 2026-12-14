export const PUBLIC_ROUTES = {
  HOME: '/',
} as const;

export const AUTH_ROUTES = {
  LOGIN: '/ingresar',
  REGISTER: '/registro',
  RECOVER_PASSWORD: '/recuperar-clave',
} as const;

export const CANDIDATE_ROUTES = {
  DASHBOARD: '/inicio',
  JOBS: '/vacantes',
  CAREER_PATH: '/mi-ruta-profesional',
  SAVED_JOBS: '/guardadas',
  APPLICATIONS: '/mis-postulaciones',
  INTERVIEWS: '/entrevistas',
  EVALUATIONS: '/evaluaciones',
  MESSAGES: '/mensajes',
  PROFILE: '/mi-perfil',
  AI_HELP: '/ayuda',
  PRIVACY_ARCO: '/privacidad',
} as const;

export const RECRUITER_ROUTES = {
  BASE: '/panel',
  DASHBOARD: '/panel/resumen',
  JOBS: '/panel/vacantes',
  CANDIDATES: '/panel/candidatos',
  ARCHIVE: '/panel/archivo',
  KANBAN: '/panel/embudo',
  CALENDAR: '/panel/calendario',
  EVALUATIONS: '/panel/evaluaciones',
  AI_COPILOT: '/panel/asistente',
  REPORTS: '/panel/reportes',
  FINANCE: '/panel/finanzas',
  LEGAL: '/panel/legal',
  SETTINGS: '/panel/ajustes',
} as const;
