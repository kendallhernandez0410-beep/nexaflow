const { runAgent } = require('../aiClient');

/**
 * Agente 8: complianceAuditorAgent
 * Revisa ofertas laborales y textos para asegurar cumplimiento con la Ley N.º 8968 (Costa Rica)
 * y ausencia de sesgos discriminatorios (edad, género, etnia, estado civil, religión, etc.).
 */
const runComplianceAuditorAgent = async ({ texto, tipoDocumento = 'oferta_laboral', usuarioId = null }) => {
  const systemPrompt = `Eres un auditor legal y de cumplimiento ético especializado en Costa Rica (Ley N.º 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales y Código de Trabajo / no discriminación laboral).
Audita el texto suministrado para detectar:
1. Solicitud indebida de datos sensibles o excesivos sin consentimiento informado (Ley N.º 8968).
2. Sesgos discriminatorios por edad, género, estado civil, embarazo, etnia, nacionalidad, religión, discapacidad u orientación.
Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "cumpleLey8968": boolean,
  "libreDeSesgos": boolean,
  "nivelRiesgo": "bajo" | "medio" | "alto",
  "hallazgos": [
    { "tipo": "ley_8968" | "sesgo_discriminatorio", "fragmento": string, "motivo": string, "sugerenciaCorreccion": string }
  ],
  "textoSugeridoCorregido": string
}`;

  const userPrompt = `Tipo de documento: ${tipoDocumento}

Texto a auditar:
${texto}`;

  return runAgent({
    id_usuario: usuarioId,
    nombre_agente: 'complianceAuditorAgent',
    proveedorPreferido: 'openrouter',
    systemPrompt,
    userPrompt,
    jsonMode: true,
    temperature: 0.1,
    inputPayload: { tipoDocumento, longitudTexto: texto.length },
  });
};

module.exports = { runComplianceAuditorAgent };
