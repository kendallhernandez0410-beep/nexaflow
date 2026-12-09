/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        nexa: {
          deep: '#1E1B4B',     // Índigo Profundo (Sidebar y fondos oscuros)
          primary: '#4338CA',  // Azul Índigo (Botones principales y acentos activos)
          glow: '#818CF8',     // Índigo Luminoso (Hover y detalles)
          soft: '#EEF2FF',     // Lavanda Suave (Fondos de tarjetas y resaltados)
          slate: '#0F172A',    // Pizarra Oscuro (Textos principales)
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
