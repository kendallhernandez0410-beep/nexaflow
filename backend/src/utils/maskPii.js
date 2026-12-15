const NAME_STOPWORDS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'san', 'santa']);

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Enmascara PII (correos, cédulas CR, IDs numéricos, teléfonos, direcciones físicas
 * y URLs / redes sociales) antes de enviar prompts a modelos externos (Ley N.º 8968).
 */
const maskPii = (text) => {
  if (typeof text !== 'string' || !text) return text;
  return text
    // Correos electrónicos
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL_REDACTADO]')
    // URLs completas y dominios de redes sociales
    .replace(/\bhttps?:\/\/[^\s)]+/gi, '[URL_REDACTADA]')
    .replace(
      /\b(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|instagram\.com|facebook\.com|twitter\.com|x\.com|behance\.net|dribbble\.com|tiktok\.com)\/[^\s,)]+/gi,
      '[RED_SOCIAL_REDACTADA]'
    )
    .replace(/(^|\s)@[a-zA-Z0-9._-]{3,}/g, '$1[USUARIO_REDACTADO]')
    // Cédulas de Costa Rica y números de identificación de 9 a 12 dígitos
    .replace(/\b\d-\d{4}-\d{4}\b/g, '[CEDULA_REDACTADA]')
    .replace(/\b\d{9,12}\b/g, '[ID_REDACTADO]')
    // Teléfonos de Costa Rica e internacionales frecuentes
    .replace(/(?:\+506[\s-]?)?\b[245678]\d{3}[\s-]?\d{4}\b/g, '[TELEFONO_REDACTADO]')
    .replace(/\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g, '[TELEFONO_REDACTADO]')
    // Direcciones físicas frecuentes en Costa Rica
    .replace(
      /\b(?:direcci[oó]n\s*:\s*[^\n;]{4,80})/gi,
      'Dirección: [DIRECCION_REDACTADA]'
    )
    .replace(
      /\b(?:barrio|residencial|condominio|urbanizaci[oó]n|calle|avenida|av\.|distrito|cant[oó]n|provincia)\s+[A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s.,#-]{3,50}/gi,
      '[DIRECCION_REDACTADA]'
    )
    .replace(
      /\b\d+\s*(?:m|mts|metros)\s+(?:norte|sur|este|oeste)[^\n.;,]{0,40}/gi,
      '[DIRECCION_REDACTADA]'
    );
};

/**
 * Función centralizada para preparar cualquier texto de CV antes de enviarlo a un modelo de IA.
 * - Aplica `maskPii` (correo, teléfono, cédula, direcciones y URLs/redes sociales).
 * - Cuando `hideName` es true (por defecto), oculta también el nombre del candidato
 *   (tanto si se pasa `candidateName` como encabezados explícitos `Nombre:` / `Candidato:`).
 * - Aplica enmascarado extra si se pasan PII explícitas (`correo`, `telefono`, `cedula`).
 * - Recorta a `maxLength` caracteres sin persistir nada en disco ni en base de datos.
 */
const prepareCvForModel = (
  rawCvText,
  { hideName = true, candidateName = null, extraPii = {}, maxLength = 8000 } = {}
) => {
  if (!rawCvText || typeof rawCvText !== 'string') return '';

  let sanitized = maskPii(rawCvText.trim());

  if (extraPii && typeof extraPii === 'object') {
    if (extraPii.correo) {
      sanitized = sanitized.replace(
        new RegExp(escapeRegex(extraPii.correo), 'gi'),
        '[EMAIL_REDACTADO]'
      );
    }
    if (extraPii.cedula) {
      sanitized = sanitized.replace(
        new RegExp(escapeRegex(extraPii.cedula), 'gi'),
        '[CEDULA_REDACTADA]'
      );
    }
    if (extraPii.telefono) {
      const digits = String(extraPii.telefono).replace(/\D/g, '');
      sanitized = sanitized.replace(
        new RegExp(escapeRegex(extraPii.telefono), 'gi'),
        '[TELEFONO_REDACTADO]'
      );
      if (digits.length >= 8) {
        const last8 = digits.slice(-8);
        sanitized = sanitized.replace(
          new RegExp(`${last8.slice(0, 4)}[\\s-]?${last8.slice(4)}`, 'g'),
          '[TELEFONO_REDACTADO]'
        );
      }
    }
  }

  if (hideName) {
    // Ocultar encabezados explícitos de nombre en el CV
    sanitized = sanitized.replace(
      /\b(nombre(?:\s+completo)?|candidat[oa]|postulante)\s*:\s*[^\n|,;]{2,60}/gi,
      '$1: [NOMBRE_REDACTADO]'
    );

    // Ocultar nombre conocido del candidato y sus tokens principales
    if (candidateName && typeof candidateName === 'string') {
      const cleanName = candidateName.trim();
      if (cleanName.length >= 3) {
        sanitized = sanitized.replace(
          new RegExp(escapeRegex(cleanName), 'gi'),
          '[NOMBRE_REDACTADO]'
        );
        const tokens = cleanName
          .split(/\s+/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 3 && !NAME_STOPWORDS.has(t.toLowerCase()));
        for (const token of tokens) {
          sanitized = sanitized.replace(
            new RegExp(`\\b${escapeRegex(token)}\\b`, 'gi'),
            '[NOMBRE_REDACTADO]'
          );
        }
      }
    }
  }

  return sanitized.slice(0, maxLength);
};

module.exports = {
  maskPii,
  prepareCvForModel,
};
