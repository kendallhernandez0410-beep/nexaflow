/**
 * Plantilla de Carta de Rechazo / Cierre de Proceso — NexaFlow Costa Rica.
 */
module.exports = {
  tipo: 'rechazo',
  tituloDocumento: 'Comunicación de Cierre de Proceso de Selección',
  filePrefix: 'carta-rechazo',
  camposObligatoriosCondiciones: [],
  instruccionesIa:
    'Redacta los párrafos de cortesía para una carta respetuosa, empática y profesional de cierre de proceso (no selección) en Costa Rica. Agradece el tiempo del candidato, evita cualquier sesgo o motivo discriminatorio y menciona el respeto a sus datos bajo la Ley N.º 8968. NO inventes fechas ni salarios.',
  construirBloqueFactual({ datosBd }) {
    return {
      tituloSeccion: 'Referencia del Proceso',
      filas: [
        { etiqueta: 'Candidato(a)', valor: datosBd.candidatoNombre },
        { etiqueta: 'Vacante evaluada', valor: datosBd.vacanteTitulo },
        { etiqueta: 'Empresa', valor: datosBd.empresaNombre },
        { etiqueta: 'Ubicación', valor: datosBd.vacanteUbicacion || 'Costa Rica' },
      ],
    };
  },
  fallbackCortesia({ datosBd }) {
    return {
      saludo: `Estimado(a) ${datosBd.candidatoNombre},`,
      parrafo_principal: `Agradecemos sinceramente su interés en formar parte de ${datosBd.empresaNombre} y el tiempo dedicado al proceso de selección para la posición de ${datosBd.vacanteTitulo}. En esta ocasión hemos decidido continuar con otro perfil que se ajusta más estrechamente a las necesidades actuales del puesto.`,
      parrafo_cierre:
        'Valoramos su trayectoria profesional y le invitamos a mantenerse atento(a) a futuras oportunidades en NexaFlow Costa Rica. Sus datos personales se gestionan estrictamente conforme a la Ley N.º 8968.',
      despedida: `Cordialmente,\nEquipo de Atracción de Talento — ${datosBd.empresaNombre}`,
    };
  },
};
