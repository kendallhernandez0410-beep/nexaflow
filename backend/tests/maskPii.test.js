const { maskPii } = require('../src/services/aiClient');

describe('maskPii (minimización de datos personales Ley N.º 8968 en prompts IA)', () => {
  it('debe redactar correos electrónicos, cédulas con guiones, cédulas jurídicas y teléfonos CR', () => {
    const input =
      'Candidata Laura Solís, cédula 1-1623-0845, jurídica 3101123456, correo laura.solis@correo.cr, tel +506 8842-1930.';

    const masked = maskPii(input);

    expect(masked).not.toContain('1-1623-0845');
    expect(masked).not.toContain('3101123456');
    expect(masked).not.toContain('laura.solis@correo.cr');
    expect(masked).not.toContain('8842-1930');
    expect(masked).toContain('[CEDULA_REDACTADA]');
    expect(masked).toContain('[ID_REDACTADO]');
    expect(masked).toContain('[EMAIL_REDACTADO]');
    expect(masked).toContain('[TELEFONO_REDACTADO]');
  });

  it('debe preservar el texto técnico y habilidades profesionales intactas', () => {
    const input = 'Experiencia de 6 años en React, TypeScript, Node.js, Express y MySQL 8.0.';
    expect(maskPii(input)).toBe(input);
  });

  it('debe manejar entradas vacías o nulas sin lanzar errores', () => {
    expect(maskPii('')).toBe('');
    expect(maskPii(null)).toBeNull();
  });
});
