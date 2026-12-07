# Libro de Marca — NexaFlow Costa Rica

**Eslogan oficial:** *"Conectamos talento, impulsamos futuro."*

---

## 1. Concepto y Personalidad de Marca
**NexaFlow Costa Rica** combina **Nexa** (conexión inteligente entre personas y organizaciones) y **Flow** (flujo continuo y transparente en los procesos de selección). La marca comunica **confianza institucional, innovación tecnológica ética y cercanía humana** bajo el marco legal costarricense (Ley N.º 8968).

- **Tono de voz:** profesional, claro, inclusivo, empático y directo (español neutro/costarricense, sin tecnicismos innecesarios ni sesgos).

---

## 2. Logotipo, Isotipo y Versiones
- **Isotipo:** letra **«N»** estilizada de trazo fluido y ascendente que representa la conexión entre candidato y empresa.
- **Versiones oficiales (en `frontend/public/`):**
  - **Versión Principal (sobre fondos claros):** `nexaflow-logo.png` — Isotipo degradado Índigo + tipografía en `#1E1B4B`.
  - **Versión Negativa / Clara (sobre fondos oscuros `#1E1B4B`):** `nexaflow-logo-light.png` — Isotipo luminoso + tipografía blanca `#FFFFFF`.
  - **Favicon / App Icon:** `favicon.svg` — Isotipo «N» en contenedor redondeado degradado Índigo.
- **Retícula y área de protección:** margen mínimo libre alrededor del imagotipo equivalente a la altura de la letra «x» (`1x`) en los cuatro lados.
- **Tamaños mínimos:**
  - Digital: **120 px** de ancho para imagotipo completo; **24 × 24 px** para isotipo solo.
  - Impreso: **30 mm** de ancho para imagotipo completo; **8 mm** para isotipo solo.

---

## 3. Paleta Cromática Oficial (HEX, RGB y CMYK)

| Rol Cromático | Nombre | HEX | RGB | CMYK | Uso principal |
|---|---|---|---|---|---|
| Primario Oscuro | **Índigo Profundo** | `#1E1B4B` | `rgb(30, 27, 75)` | `C:60 M:64 Y:0 K:71` | Barra lateral, encabezados, banners, fondos oscuros |
| Primario Marca | **Azul Índigo** | `#4338CA` | `rgb(67, 56, 202)` | `C:67 M:72 Y:0 K:21` | Botones primarios (CTA), enlaces activos, acentos clave |
| Secundario / Acento | **Índigo Luminoso** | `#818CF8` | `rgb(129, 140, 248)` | `C:48 M:44 Y:0 K:3` | Hover, badges IA, detalles sobre fondos oscuros |
| Superficie Suave | **Índigo Niebla** | `#EEF2FF` | `rgb(238, 242, 255)` | `C:7 M:5 Y:0 K:0` | Fondos de tarjetas destacadas, avisos legales y estados activos |
| Neutro Texto | **Pizarra Oscuro** | `#0F172A` | `rgb(15, 23, 42)` | `C:64 M:45 Y:0 K:84` | Títulos y cuerpo de texto principal |
| Neutro Fondo | **Blanco / Slate 50** | `#F8FAFC` | `rgb(248, 250, 252)` | `C:2 M:1 Y:0 K:1` | Fondo general de la aplicación |
| Semántico Éxito | **Esmeralda** | `#10B981` | `rgb(16, 185, 129)` | `C:90 M:0 Y:30 K:27` | Validaciones Hacienda al día, estados aprobados |
| Semántico Alerta | **Ámbar** | `#F59E0B` | `rgb(245, 158, 11)` | `C:0 M:35 Y:96 K:4` | Advertencias, morosidad o acciones pendientes |
| Semántico Error | **Rojo Coral** | `#EF4444` | `rgb(239, 68, 68)` | `C:0 M:72 Y:72 K:6` | Errores de formulario y confirmaciones destructivas ARCO |

---

## 4. Tipografía, Iconografía y Fotografía
- **Tipografía principal:** **Inter** (Google Fonts / Tailwind `font-sans`) — pesos `400` (cuerpo), `600` (etiquetas y botones), `700`–`800` (títulos y métricas KPI).
- **Tipografía monoespaciada:** `ui-monospace` / `JetBrains Mono` para códigos CABYS, cédulas, tokens y referencias de auditoría.
- **Iconografía:** librería **Lucide React** con trazo uniforme `1.75px`–`2px`, puntas redondeadas y alineación óptica con texto.
- **Fotografía:** luz natural, entornos colaborativos y diversos de profesionales en Costa Rica, encuadres limpios sin filtros estridentes ni bancos artificiales.

---

## 5. Usos Incorrectos
- No deformar proporciones ni estirar el isotipo «N».
- No aplicar el logotipo oscuro sobre fondos oscuros sin contraste suficiente (mínimo WCAG AA `4.5:1`).
- No alterar los colores institucionales por neones o degradados ajenos a la paleta Índigo.
- No añadir sombras pesadas, contornos gruesos ni rotar el imagotipo.

---

## 6. Aplicaciones Digitales
- **Interfaz Web ATS (Desktop y Móvil):** sidebar `#1E1B4B`, tarjetas limpias con bordes `border-indigo-100`, botones `bg-[#4338CA]`.
- **Banners Sociales de Vacantes (`1200 × 628 px`):** generados automáticamente por `mediaBannerAgent.js` con degradado `#1E1B4B` → `#4338CA`, detalles `#818CF8`, isotipo «N» y eslogan oficial.
- **Correos Transaccionales SMTP:** cabecera `#1E1B4B` con tipografía Inter y botón CTA `#4338CA` (`mailService.js`).
