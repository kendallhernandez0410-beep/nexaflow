/**
 * Plantilla de Carta de Bienvenida Corporativa — NexaFlow Costa Rica.
 */
module.exports = {
  tipo: 'bienvenida',
  tituloDocumento: 'Carta de Bienvenida Corporativa',
  filePrefix: 'carta-bienvenida',
  camposObligatoriosCondiciones: [],
  instruccionesIa:
    'Redacta los párrafos de cortesía para una carta cálida y profesional de bienvenida corporativa en Costa Rica. Celebra la incorporación del nuevo integrante al equipo y transmite entusiasmo por su proceso de inducción (onboarding). NO inventes salarios, fechas ni beneficios no suministrados.',
  construirBloqueFactual({ datosBd, condiciones }) {
    const filas = [
      { etiqueta: 'Nuevo(a) integrante', valor: datosBd.candidatoNombre },
      { etiqueta: 'Puesto', valor: datosBd.vacanteTitulo },
      { etiqueta: 'Empresa', valor: datosBd.empresaNombre },
      { etiqueta: 'Modalidad', valor: condiciones.modalidad || datosBd.vacanteModalidad || 'Híbrido' },
      { etiqueta: 'Ubicación', valor: datosBd.vacanteUbicacion || 'Costa Rica' },
    ];
    if (condiciones.fechaInicio) {
      filas.push({ etiqueta: 'Fecha de ingreso', valor: String(condiciones.fechaInicio) });
    }
    if (condiciones.jornada) {
      filas.push({ etiqueta: 'Jornada laboral', valor: String(condiciones.jornada) });
    }
    return {
      tituloSeccion: 'Datos de Incorporación',
      filas,
    };
  },
  fallbackCortesia({ datosBd }) {
    return {
      saludo: `¡Bienvenido(a), ${datosBd.candidatoNombre}!`,
      parrafo_principal: `En nombre de todo el equipo de ${datosBd.empresaNombre}, le damos la más cordial bienvenida como parte de nuestra organización en el rol de ${datosBd.vacanteTitulo}. Nos entusiasma contar con su talento para construir juntos los próximos retos.`,
      parrafo_cierre:
        'Nuestro equipo de Talento Humano coordinará su agenda de inducción, accesos corporativos y presentación con el equipo para asegurar un inicio exitoso.',
      despedida: `Con entusiasmo,\nEquipo de Talento Humano — ${datosBd.empresaNombre}`,
    };
  },
};
