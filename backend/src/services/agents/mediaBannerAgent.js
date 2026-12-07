const aiAuditModel = require('../../models/aiAuditModel');
const { runAgent, hasAnyAiProvider } = require('../aiClient');

const escapeXml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const truncate = (str, max) => {
  const clean = String(str || '').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
};

/**
 * Construye una pieza gráfica SVG de alta resolución (1200x628px, formato LinkedIn/redes)
 * siguiendo estrictamente el Libro de Marca de NexaFlow Costa Rica.
 */
const buildNexaFlowBannerSvg = ({
  titulo,
  modalidad,
  ubicacion,
  area,
  salario,
  headline,
  bullets,
  callToAction,
}) => {
  const safeHeadline = escapeXml(truncate(headline || `¡Buscamos ${titulo}!`, 54));
  const safeTitulo = escapeXml(truncate(titulo, 52));
  const safeModalidad = escapeXml(modalidad || 'Híbrido');
  const safeUbicacion = escapeXml(truncate(ubicacion || 'Costa Rica', 28));
  const safeArea = escapeXml(truncate(area || 'Tecnología', 26));
  const safeSalario = salario ? escapeXml(truncate(salario, 32)) : '';
  const safeCta = escapeXml(truncate(callToAction || 'Postúlate hoy en nexaflow.cr', 36));
  const safeBullets = (Array.isArray(bullets) ? bullets : [])
    .slice(0, 3)
    .map((b) => escapeXml(truncate(b, 68)));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="628" viewBox="0 0 1200 628" fill="none">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1200" y2="628" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1E1B4B" />
      <stop offset="60%" stop-color="#2E2A7B" />
      <stop offset="100%" stop-color="#4338CA" />
    </linearGradient>
    <linearGradient id="nGrad" x1="12" y1="54" x2="58" y2="10" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#818CF8" />
      <stop offset="100%" stop-color="#EEF2FF" />
    </linearGradient>
    <linearGradient id="accentGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#818CF8" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#4338CA" stop-opacity="0.05" />
    </linearGradient>
  </defs>

  <!-- Fondo institucional degradado #1E1B4B -> #4338CA -->
  <rect width="1200" height="628" fill="url(#bgGrad)" />

  <!-- Elementos geométricos decorativos en Índigo Luminoso (#818CF8) -->
  <circle cx="1080" cy="110" r="220" fill="url(#accentGlow)" />
  <circle cx="1020" cy="540" r="180" fill="#818CF8" fill-opacity="0.12" />
  <rect x="0" y="0" width="14" height="628" fill="#818CF8" />

  <!-- Header: Isotipo N fluida + NexaFlow Costa Rica -->
  <g transform="translate(64, 48)">
    <rect width="58" height="58" rx="14" fill="#FFFFFF" fill-opacity="0.12" stroke="#818CF8" stroke-opacity="0.45" />
    <path d="M14 44L21.5 19.5C22.7 15.8 27.3 15 29.6 18.1L38 29.8L42.3 16H48.5L41 40.5C39.8 44.2 35.2 45 32.9 41.9L24.5 30.2L20.2 44H14Z" fill="url(#nGrad)" />
    <text x="76" y="29" fill="#FFFFFF" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="28" font-weight="800">NexaFlow</text>
    <text x="76" y="51" fill="#A5B4FC" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="14" font-weight="600" letter-spacing="1.2">COSTA RICA · OPORTUNIDAD LABORAL</text>
  </g>

  <!-- Badge de Área -->
  <g transform="translate(880, 56)">
    <rect width="256" height="40" rx="20" fill="#EEF2FF" fill-opacity="0.14" stroke="#818CF8" stroke-opacity="0.5" />
    <text x="128" y="25" text-anchor="middle" fill="#EEF2FF" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="14" font-weight="700">${safeArea}</text>
  </g>

  <!-- Headline principal -->
  <text x="64" y="178" fill="#818CF8" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">${safeHeadline}</text>
  <text x="64" y="232" fill="#FFFFFF" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="40" font-weight="800">${safeTitulo}</text>

  <!-- Pills de Modalidad, Ubicación y Salario -->
  <g transform="translate(64, 260)">
    <rect x="0" y="0" width="165" height="38" rx="19" fill="#4338CA" stroke="#818CF8" stroke-opacity="0.6" />
    <text x="82" y="24" text-anchor="middle" fill="#FFFFFF" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="15" font-weight="700">${safeModalidad}</text>

    <rect x="180" y="0" width="275" height="38" rx="19" fill="#FFFFFF" fill-opacity="0.12" />
    <text x="317" y="24" text-anchor="middle" fill="#EEF2FF" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="15" font-weight="600">${safeUbicacion}</text>

    ${
      safeSalario
        ? `<rect x="470" y="0" width="310" height="38" rx="19" fill="#10B981" fill-opacity="0.22" stroke="#34D399" stroke-opacity="0.55" />
    <text x="625" y="24" text-anchor="middle" fill="#A7F3D0" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="15" font-weight="700">${safeSalario}</text>`
        : ''
    }
  </g>

  <!-- Tarjeta con 3 Bullets clave -->
  <rect x="64" y="326" width="1072" height="176" rx="18" fill="#FFFFFF" fill-opacity="0.08" stroke="#818CF8" stroke-opacity="0.3" />
  ${safeBullets
    .map(
      (b, idx) => `
  <g transform="translate(94, ${366 + idx * 48})">
    <circle cx="8" cy="-5" r="6" fill="#818CF8" />
    <text x="28" y="0" fill="#EEF2FF" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="20" font-weight="600">${b}</text>
  </g>`
    )
    .join('')}

  <!-- Footer con CTA + Eslogan institucional -->
  <g transform="translate(64, 530)">
    <rect width="360" height="52" rx="12" fill="#EEF2FF" />
    <text x="180" y="32" text-anchor="middle" fill="#1E1B4B" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="17" font-weight="800">${safeCta}</text>
    <text x="1072" y="32" text-anchor="end" fill="#C7D2FE" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="18" font-weight="600" font-style="italic">"Conectamos talento, impulsamos futuro."</text>
  </g>
</svg>`;
};

/**
 * Agente Generador de Contenido Multimedia: mediaBannerAgent
 * Genera copy publicitario (headline + 3 bullets + CTA) y pieza gráfica SVG 1200x628px
 * descargable en PNG siguiendo el Libro de Marca de NexaFlow Costa Rica.
 */
const runMediaBannerAgent = async ({
  titulo,
  modalidad = 'Híbrido',
  ubicacion = 'Costa Rica',
  area = 'Tecnología',
  salario = '',
  usuarioId = null,
}) => {
  const startedAt = Date.now();

  let copy = {
    headline: `¡Impulsa tu carrera en ${area}!`,
    bullets: [
      `Modalidad ${modalidad} con flexibilidad en ${ubicacion}`,
      'Proyectos tecnológicos de alto impacto y crecimiento profesional',
      'Proceso transparente con evaluación ágil y cumplimiento Ley N.º 8968',
    ],
    callToAction: 'Postúlate hoy en NexaFlow CR',
  };
  let modeloUsado = 'nexaflow-brand-studio-v1';
  let bitacoraId = null;

  if (hasAnyAiProvider()) {
    try {
      const aiRes = await runAgent({
        id_usuario: usuarioId,
        nombre_agente: 'mediaBannerAgent',
        proveedorPreferido: 'openrouter',
        systemPrompt: `Eres un director creativo de Employer Branding para NexaFlow Costa Rica.
Genera un copy publicitario breve y atractivo para un banner de LinkedIn (1200x628px), libre de sesgos discriminatorios.
Devuelve ÚNICAMENTE un JSON válido:
{
  "headline": string (máx 48 caracteres),
  "bullets": [string, string, string] (3 beneficios/requisitos cortos, máx 62 caracteres c/u),
  "callToAction": string (máx 30 caracteres)
}`,
        userPrompt: `Vacante: ${titulo}\nÁrea: ${area}\nModalidad: ${modalidad}\nUbicación: ${ubicacion}\nSalario: ${salario || 'Competitivo'}`,
        inputPayload: { titulo, modalidad, ubicacion, area, salario },
        jsonMode: true,
        temperature: 0.6,
      });
      if (aiRes.resultado?.headline) {
        copy = {
          headline: aiRes.resultado.headline,
          bullets: Array.isArray(aiRes.resultado.bullets) ? aiRes.resultado.bullets : copy.bullets,
          callToAction: aiRes.resultado.callToAction || copy.callToAction,
        };
      }
      modeloUsado = aiRes.modelo;
      bitacoraId = aiRes.bitacoraId;
    } catch (_) {
      // Continuar con copy de marca determinístico
    }
  } else {
    try {
      const log = await aiAuditModel.logUsage({
        usuarioId,
        agente: 'mediaBannerAgent',
        modelo: modeloUsado,
        promptResumen: `Generación de banner social 1200x628 para "${titulo}"`,
        entrada: { titulo, modalidad, ubicacion, area, salario },
        salida: copy,
        latenciaMs: Date.now() - startedAt,
        estado: 'exito',
      });
      bitacoraId = log ? log.id : null;
    } catch (_) {
      // Silenciar fallo secundario
    }
  }

  const svgMarkup = buildNexaFlowBannerSvg({
    titulo,
    modalidad,
    ubicacion,
    area,
    salario,
    headline: copy.headline,
    bullets: copy.bullets,
    callToAction: copy.callToAction,
  });

  return {
    agente: 'mediaBannerAgent',
    modelo: modeloUsado,
    latenciaMs: Date.now() - startedAt,
    bitacoraId,
    dimensiones: { width: 1200, height: 628 },
    copy,
    svgMarkup,
  };
};

module.exports = { runMediaBannerAgent, buildNexaFlowBannerSvg };
