/**
 * Plantilla de Oferta Laboral Formal — NexaFlow Costa Rica.
 * Los datos factuales provienen exclusivamente de MySQL y condiciones validadas.
 */
module.exports = {
  tipo: 'oferta',
  tituloDocumento: 'Carta de Oferta Laboral',
  filePrefix: 'oferta-laboral',
  camposObligatoriosCondiciones: ['salario', 'fechaInicio'],
  instruccionesIa:
    'Redacta los párrafos de cortesía para una carta formal de oferta laboral en Costa Rica. Expresa entusiasmo profesional por incorporar al candidato al equipo, manteniendo un tono cordial, inclusivo y claro. NO inventes salarios, fechas, beneficios ni cláusulas legales porque los datos factuales se insertan desde la base de datos.',
  construirBloqueFactual({ datosBd, condiciones }) {
    const filas = [
      { etiqueta: 'Candidato(a)', valor: datosBd.candidatoNombre },
      { etiqueta: 'Puesto ofrecido', valor: datosBd.vacanteTitulo },
      { etiqueta: 'Empresa', valor: datosBd.empresaNombre },
      { etiqueta: 'Cédula jurídica', valor: datosBd.empresaCedula || 'Registrada en NexaFlow' },
      { etiqueta: 'Ubicación', valor: datosBd.vacanteUbicacion || 'Costa Rica' },
      { etiqueta: 'Modalidad', valor: condiciones.modalidad || datosBd.vacanteModalidad || 'Híbrido' },
      { etiqueta: 'Salario ofrecido', valor: String(condiciones.salario) },
      { etiqueta: 'Fecha estimada de inicio', valor: String(condiciones.fechaInicio) },
      {
        etiqueta: 'Jornada laboral',
        valor: condiciones.jornada || 'Tiempo completo (conforme al Código de Trabajo de Costa Rica)',
      },
    ];
    return {
      tituloSeccion: 'Condiciones Factuales de la Oferta',
      filas,
    };
  },
  fallbackCortesia({ datosBd }) {
    return {
      saludo: `Estimado(a) ${datosBd.candidatoNombre},`,
      parrafo_principal: `Nos complace extenderle esta propuesta formal para integrarse al equipo de ${datosBd.empresaNombre} en la posición de ${datosBd.vacanteTitulo}. Durante el proceso de selección valoramos muy positivamente su perfil profesional y experiencia.`,
      parrafo_cierre:
        'Agradecemos revisar las condiciones detalladas en este borrador y comunicarnos cualquier consulta o confirmación de aceptación por los canales oficiales de reclutamiento.',
      despedida: `Atentamente,\nEquipo de Atracción de Talento — ${datosBd.empresaNombre}`,
    };
  },
};
