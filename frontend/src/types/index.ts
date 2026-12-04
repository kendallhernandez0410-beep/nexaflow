export type UserRole = 'candidato' | 'reclutador' | 'admin';
export type PortalType = 'candidato' | 'reclutador-admin';

export interface AuthUser {
  id: string;
  nombre_completo: string;
  correo: string;
  rol: UserRole;
  titular?: string;
  telefono?: string;
  ubicacion?: string;
  cedula?: string;
  habilidades?: string[];
  cv_texto?: string;
  perfilPublico?: boolean;
  estado?: 'activo' | 'anonimizado' | 'eliminado';
}

export type JobModality = 'Remoto' | 'Híbrido' | 'Presencial';
export type JobStatus = 'Activa' | 'Pausada' | 'Cerrada';
export type KanbanStage = 'Postulados' | 'Preselección' | 'Entrevista' | 'Oferta';

export interface JobVacancy {
  id: string;
  titulo: string;
  empresa: string;
  area: string;
  ubicacion: string;
  modalidad: JobModality;
  salarioMinCrc: number;
  salarioMaxCrc: number;
  estado: JobStatus;
  descripcion: string;
  requisitos: string[];
  publicadaHace: string;
}

export interface CandidateApplication {
  id: string;
  vacanteId: string;
  vacanteTitulo: string;
  empresa: string;
  etapa: KanbanStage;
  fechaPostulacion: string;
  compatibilidadIa: number;
  cvNombreArchivo?: string;
  cvTamanoKb?: number;
  cvDataUrl?: string;
}

export interface InterviewItem {
  id: string;
  diaSemana: 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes';
  fecha: string;
  hora: string;
  candidatoNombre: string;
  vacanteTitulo: string;
  entrevistador: string;
  enlaceSala: string;
  estado: 'Pendiente' | 'Confirmada' | 'Reprogramada';
}

export interface TechQuestion {
  id: number;
  tema: string;
  enunciado: string;
  opciones: { A: string; B: string; C: string; D: string };
  respuestaCorrecta: 'A' | 'B' | 'C' | 'D';
  explicacion: string;
}

export interface TechEvaluation {
  id: string;
  titulo: string;
  puesto: string;
  nivel: 'Junior' | 'Mid' | 'Senior';
  tiempoMinutos: number;
  estado: 'Pendiente' | 'Completada';
  calificacion?: number;
  origen: 'Manual' | 'IA';
  preguntas: TechQuestion[];
}

export interface ChatMessage {
  id: string;
  conversacionId: string;
  remitente: 'candidato' | 'reclutador';
  nombreRemitente: string;
  contenido: string;
  hora: string;
}

export interface CandidateProfileRow {
  id: string;
  nombre: string;
  correo: string;
  telefono?: string;
  puestoObjetivo: string;
  vacanteId: string;
  vacanteTitulo: string;
  ubicacion: string;
  compatibilidadIa: number;
  etapa: KanbanStage;
  habilidades: string[];
  cvTexto: string;
  urlCvPdf?: string;
  resumenAjuste?: string;
}

export interface LegalAuditEntry {
  id: string;
  fecha: string;
  usuario: string;
  accion: string;
  leyReferencia: string;
  versionPolitica: string;
  ip: string;
}

export interface InternalUserAccount {
  id: string;
  nombre: string;
  correo: string;
  rol: UserRole;
  departamento: string;
  activo: boolean;
}
