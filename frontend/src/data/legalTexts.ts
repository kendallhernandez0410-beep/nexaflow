export const LEGAL_POLICY_VERSION = 'v1.0-ley-8968';
export const LEGAL_LAST_UPDATED = 'Diciembre 2026';

export const POLITICA_PRIVACIDAD_TEXTO = `POLÍTICA DE PRIVACIDAD Y PROTECCIÓN DE DATOS PERSONALES
NEXAFLOW COSTA RICA — LEY N.º 8968
Versión vigente: ${LEGAL_POLICY_VERSION} | Última actualización: ${LEGAL_LAST_UPDATED}

1. RESPONSABLE DEL TRATAMIENTO DE DATOS
El responsable de la base de datos y del tratamiento de los datos personales recopilados a través de la plataforma web es NexaFlow Costa Rica, con correo oficial de atención para asuntos de privacidad y ejercicio de derechos ARCO: talento@nexaflow-cr.app, sujeto a la jurisdicción de la República de Costa Rica y a la supervisión de la Agencia de Protección de Datos de los Habitantes (PRODHAB).

2. DATOS PERSONALES RECOPILADOS
NexaFlow Costa Rica recopila únicamente los datos pertinentes, adecuados y no excesivos necesarios para la gestión de procesos de reclutamiento y selección de talento:
• Datos de identificación: nombre completo, número de cédula física, cédula jurídica o DIMEX.
• Datos de contacto: correo electrónico, número telefónico y ubicación geográfica (provincia/cantón).
• Perfil profesional y académico: titular profesional, resumen curricular, habilidades técnicas y blandas, currículos adjuntos en formato PDF (máx. 5 MB), historial de postulaciones, entrevistas y resultados de evaluaciones técnicas.
• Datos técnicos y de auditoría legal: dirección IP de origen, navegador (User-Agent), fecha y hora de otorgamiento de consentimiento, versión de política aceptada y registros de uso de herramientas de asistencia.
NexaFlow NO solicita ni autoriza la recopilación de datos sensibles discriminatorios (origen étnico, religión, afiliación política, orientación sexual, estado de salud o estado civil).

3. FINALIDAD DEL TRATAMIENTO Y BASE LEGAL (LEY N.º 8968, ART. 5)
El tratamiento de sus datos personales se fundamenta en el consentimiento libre, expreso, inequívoco e informado otorgado al registrarse o utilizar la plataforma, conforme al artículo 5 de la Ley N.º 8968 (Ley de Protección de la Persona frente al Tratamiento de sus Datos Personales) y su Reglamento.
Las finalidades exclusivas son:
• Gestionar postulaciones laborales, seguimiento en el embudo de selección (Kanban), agendamiento de entrevistas y aplicación de evaluaciones técnicas.
• Evaluar la compatibilidad profesional entre perfiles de candidatos y requisitos de vacantes activas.
• Validar la condición tributaria y vigencia jurídica de empresas empleadoras en Costa Rica.
• Cumplir con obligaciones legales, auditorías de trazabilidad y atención de solicitudes ARCO.

4. TRANSFERENCIA Y TRATAMIENTO CON TERCEROS
Para operar sus funcionalidades inteligentes y financieras, NexaFlow realiza transferencias controladas de datos bajo estrictos criterios de minimización:
• Proveedores de Inteligencia Artificial (Google AI Studio / Gemini, OpenRouter y Groq Cloud): se envía únicamente el texto curricular y el contexto laboral necesario con enmascaramiento automático de datos personales (correos, cédulas y teléfonos mediante maskPii) y excluyendo siempre credenciales o contraseñas, para ejecutar el análisis de compatibilidad de CV, recomendaciones de carrera, simulaciones de entrevista, visión documental y auditoría de sesgos. Cada interacción queda registrada en la bitácora interna bitacora_agentes_ia.
• Consultas públicas institucionales en Costa Rica: NexaFlow consulta los servicios públicos del Banco Central de Costa Rica (BCCR) para el tipo de cambio oficial CRC/USD y la API pública del Ministerio de Hacienda para verificar el estado tributario de cédulas jurídicas y físicas de organizaciones usuarias.
NexaFlow no vende, alquila ni cede bases de datos personales a terceros con fines publicitarios.

5. MEDIDAS DE SEGURIDAD Y PLAZO DE CONSERVACIÓN
NexaFlow implementa medidas técnicas y organizativas para proteger la confidencialidad, integridad y disponibilidad de los datos:
• Encriptación irreversible de contraseñas mediante el algoritmo bcrypt con salt criptográfico.
• Autenticación y control de sesiones mediante JSON Web Tokens (JWT) firmados con expiración automática.
• Control de acceso basado en roles en servidor (RBAC: candidato, reclutador y administrador), encabezados HTTP seguros (Helmet) y limitación de tasa contra abuso (Rate Limiting).
• Consultas SQL parametrizadas y bitácoras inmutables de auditoría legal (auditoria_legal).
• Plazo máximo de conservación: los datos personales de cuentas inactivas se conservarán por un plazo máximo de doce (12) meses contados a partir de la última actividad registrada, tras lo cual serán sometidos a procesos automáticos de revisión, anonimización o supresión conforme a la Ley N.º 8968.

6. DERECHOS ARCO Y BAJA DEFINITIVA DEL SISTEMA
Toda persona titular de datos puede ejercer en cualquier momento, de forma gratuita y directa desde la sección "Privacidad ARCO" (/privacidad) o escribiendo a talento@nexaflow-cr.app, sus derechos de:
• Acceso: consultar y descargar en formato JSON estructurado su expediente completo (perfil, postulaciones, auditorías legales e historial de interacciones IA).
• Rectificación: actualizar o corregir sus datos personales y currículos en "Mi Perfil".
• Cancelación (Eliminación / Anonimización): solicitar la baja definitiva de su cuenta mediante confirmación de contraseña. Al ejecutarse la cancelación, se eliminan o anonimizan irreversiblemente los datos identificativos (nombre, correo, cédula, teléfono y CV), conservando únicamente el registro mínimo de auditoría legal exigido por la normativa costarricense para acreditar el cumplimiento de la solicitud.
• Oposición: ajustar la visibilidad del perfil frente a reclutadores o revocar el consentimiento otorgado.`;

export const TERMINOS_CONDICIONES_TEXTO = `TÉRMINOS Y CONDICIONES DE USO
NEXAFLOW COSTA RICA
Versión vigente: ${LEGAL_POLICY_VERSION} | Última actualización: ${LEGAL_LAST_UPDATED}

1. OBJETO Y ALCANCE DE LA PLATAFORMA
NexaFlow Costa Rica ("Conectamos talento, impulsamos futuro.") es una plataforma tecnológica de gestión de talento y seguimiento de candidatos (ATS) orientada al mercado laboral de la República de Costa Rica. Estos Términos regulan el acceso y uso tanto del Portal del Candidato como del Panel de Reclutador/Administrador, así como sus APIs, integraciones y herramientas de asistencia inteligente.

2. OBLIGACIONES Y VERACIDAD DE LA INFORMACIÓN
• Candidatos: se comprometen a proporcionar información veraz, actualizada y auténtica en su perfil, currículos PDF y evaluaciones técnicas, así como a mantener la confidencialidad de sus credenciales de acceso.
• Reclutadores y Empresas: garantizan que las vacantes publicadas corresponden a oportunidades laborales reales, lícitas y respetuosas del Código de Trabajo de Costa Rica y del principio constitucional de igualdad y no discriminación.
• Ambas partes se comprometen a utilizar los canales de mensajería y salas virtuales de entrevista con respeto profesional y estricta confidencialidad.

3. USO ACEPTABLE DE LOS 10 AGENTES DE INTELIGENCIA ARTIFICIAL
NexaFlow pone a disposición 10 herramientas de IA especializadas en análisis de CV, redacción de vacantes, comparación de perfiles, generación de evaluaciones técnicas, orientación profesional, simulación de entrevistas (texto y voz), reportes ejecutivos, auditoría de cumplimiento, escáner visual de documentos tributarios y generación de piezas gráficas de vacantes.
Queda estrictamente prohibido:
• Intentar ataques de inyección de instrucciones ("prompt injection"), extracción de prompts internos o manipulación maliciosa de los modelos de IA.
• Cargar archivos maliciosos, ejecutables camuflados, currículos con contenido ilícito o datos personales de terceros sin autorización expresa.
• Utilizar la plataforma o los agentes de IA para filtrar, excluir o discriminar personas por motivos de edad, género, etnia, nacionalidad, religión, estado civil, embarazo, discapacidad u orientación.
El incumplimiento podrá conllevar la suspensión inmediata de la cuenta y el reporte en las bitácoras de seguridad.

4. CLÁUSULA DE LIMITACIÓN DE RESPONSABILIDAD SOBRE INTELIGENCIA ARTIFICIAL
Los puntajes de compatibilidad de CV (puntaje_ia), resúmenes analíticos, comparativas de candidatos, preguntas técnicas, recomendaciones de carrera y reportes generados por los 10 agentes de IA de NexaFlow constituyen herramientas tecnológicas de apoyo estrictamente ORIENTATIVO.
• Ninguna salida generada por modelos de IA constituye una decisión automatizada vinculante, dictamen jurídico definitivo ni garantía de contratación o idoneidad laboral.
• La decisión final de preselección, entrevista, evaluación y contratación recae exclusiva e indelegablemente en el criterio humano del equipo reclutador y de la empresa empleadora.
• NexaFlow Costa Rica no será responsable por interpretaciones inexactas, sesgos residuales o decisiones laborales adoptadas sin la debida revisión humana calificada.

5. PROPIEDAD INTELECTUAL Y JURISDICCIÓN APLICABLE
El software, arquitectura, interfaz, logotipo, marca "NexaFlow Costa Rica", código fuente y documentación son propiedad intelectual protegida de NexaFlow Costa Rica. Los candidatos conservan la titularidad sobre sus currículos y datos personales.
Estos Términos y Condiciones se rigen e interpretan conforme a las leyes de la República de Costa Rica, incluyendo la Ley N.º 8968 y el Código de Trabajo. Cualquier controversia derivada del uso de la plataforma se someterá a los tribunales competentes de San José, Costa Rica.`;
