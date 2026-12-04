import React from 'react';
import { ShieldCheck, FileText, X } from 'lucide-react';

export type LegalModalType = 'privacy' | 'terms' | null;

interface LegalModalsProps {
  openModal: LegalModalType;
  onClose: () => void;
}

const LegalModals: React.FC<LegalModalsProps> = ({ openModal, onClose }) => {
  if (!openModal) return null;

  const isPrivacy = openModal === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-nexa-deep/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-indigo-100 bg-nexa-deep px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            {isPrivacy ? (
              <ShieldCheck className="h-5 w-5 text-nexa-glow" />
            ) : (
              <FileText className="h-5 w-5 text-nexa-glow" />
            )}
            <h2 className="text-base font-bold">
              {isPrivacy
                ? 'Política de Privacidad — Ley N.º 8968 (Costa Rica)'
                : 'Términos y Condiciones de Uso — NexaFlow Costa Rica'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-slate-700">
          {isPrivacy ? (
            <>
              <div className="rounded-xl bg-nexa-soft p-3.5 text-xs text-nexa-deep">
                <strong>Versión vigente:</strong> v1.0-ley-8968 · <strong>Jurisdicción:</strong>{' '}
                República de Costa Rica (PRODHAB).
              </div>
              <section>
                <h3 className="font-bold text-nexa-slate">1. Consentimiento Informado</h3>
                <p className="mt-1">
                  De conformidad con el artículo 5 de la Ley N.º 8968 (Protección de la Persona
                  frente al Tratamiento de sus Datos Personales), al registrarse o ingresar en
                  NexaFlow Costa Rica usted otorga consentimiento libre, expreso e informado para el
                  tratamiento de sus datos personales estrictamente con fines de reclutamiento,
                  selección de talento y gestión laboral.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-nexa-slate">2. Finalidad y Datos Recopilados</h3>
                <p className="mt-1">
                  Recopilamos datos de identificación (nombre, correo, teléfono, cédula opcional),
                  trayectoria académica y profesional (CV en PDF o texto), resultados de
                  evaluaciones técnicas y registros de auditoría legal (IP, fecha y versión de
                  política). No solicitamos datos sensibles discriminatorios.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-nexa-slate">3. Derechos ARCO</h3>
                <p className="mt-1">
                  Usted puede ejercer en cualquier momento sus derechos de <strong>Acceso</strong>,{' '}
                  <strong>Rectificación</strong>, <strong>Cancelación</strong> y{' '}
                  <strong>Oposición</strong> desde la sección <em>Mi Privacidad</em>, incluyendo la
                  descarga íntegra de su expediente en formato JSON y la anonimización o eliminación
                  definitiva de su cuenta con trazabilidad en nuestra tabla{' '}
                  <code>auditoria_legal</code>.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-nexa-slate">4. Seguridad y Conservación</h3>
                <p className="mt-1">
                  Las contraseñas se almacenan cifradas mediante <code>bcrypt</code>, las sesiones
                  utilizan tokens JWT con expiración controlada y todas las consultas a base de
                  datos están parametrizadas.
                </p>
              </section>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-nexa-soft p-3.5 text-xs text-nexa-deep">
                <strong>NexaFlow Costa Rica:</strong> "Conectamos talento, impulsamos futuro."
              </div>
              <section>
                <h3 className="font-bold text-nexa-slate">1. Aceptación de los Términos</h3>
                <p className="mt-1">
                  El acceso a los portales de Candidato y Reclutador/Administrador implica la
                  aceptación total de estos Términos y Condiciones y de la Política de Privacidad
                  bajo la legislación costarricense.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-nexa-slate">
                  2. Limitación de Responsabilidad sobre Agentes de Inteligencia Artificial
                </h3>
                <p className="mt-1">
                  NexaFlow integra 8 agentes de IA (análisis de CV, redacción de vacantes,
                  comparador de candidatos, generador de pruebas técnicas, coach de carrera,
                  simulador de entrevistas, reportes analíticos y auditoría de cumplimiento). Las
                  salidas generadas por modelos de IA son <strong>estrictamente orientativas</strong>{' '}
                  y de apoyo a la decisión humana. NexaFlow no garantiza exactitud absoluta ni
                  asume responsabilidad por decisiones de contratación tomadas sin revisión humana
                  calificada. Toda ejecución queda registrada en <code>bitacora_agentes_ia</code>.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-nexa-slate">3. Uso Prohibido y No Discriminación</h3>
                <p className="mt-1">
                  Queda estrictamente prohibido publicar ofertas laborales con sesgos
                  discriminatorios (edad, género, etnia, religión, estado civil o discapacidad) o
                  utilizar la plataforma para extraer datos personales con fines distintos al
                  reclutamiento legítimo.
                </p>
              </section>
              <section>
                <h3 className="font-bold text-nexa-slate">4. Integraciones Externas</h3>
                <p className="mt-1">
                  Las consultas de tipo de cambio (BCCR) y situación tributaria (Ministerio de
                  Hacienda) dependen de servicios públicos externos. NexaFlow ofrece mecanismos de
                  respaldo referencial en caso de indisponibilidad temporal.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <button type="button" onClick={onClose} className="btn-primary">
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalModals;
