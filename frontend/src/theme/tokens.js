// src/theme/tokens.js
// Manual estricto de diseño FichApp: Light Theme Orgánico (60-30-10)

export const COLORS = {
  // Superficies (Regla del 60%)
  bgCanvas: '#F3F6F2',        // Fondo general de pantalla (Salvia ultra tenue)
  bgSurface: '#FFFFFF',       // Tarjetas, modales y hojas inferiores
  bgSubtle: '#E6ECE5',        // Fondos de inputs inactivos, cápsulas y separadores
  bgElevated: '#F9FBF9',      // Filas alternas o sub-tarjetas

  // Marca (Regla del 30% y 10%)
  brandPrimary: '#174D50',    // Azul Petróleo Institucional (Acción primaria y cabeceras)
  brandPrimaryDark: '#0E3335',// Estado presionado (Pressed state)
  brandPrimarySoft: '#E3F0F1',// Fondo suave para elementos seleccionados
  brandAccent: '#B9E44A',     // Verde Lima Deportivo (Acentos y destacados sobre oscuro)
  brandAccentSoft: '#F1FAD8', // Fondo suave para destacar pronto-pago

  // Jerarquía de Texto (Prohibido el negro puro #000000)
  textPrimary: '#1C2420',     // Grafito profundo con subtono frío (Títulos y montos)
  textSecondary: '#526058',   // Pizarra medio (Subtítulos, etiquetas de formulario)
  textMuted: '#84928A',       // Metadatos, fechas, placeholders
  textOnPrimary: '#FFFFFF',   // Texto sobre #174D50
  textOnAccent: '#174D50',    // Texto obligatorio sobre #B9E44A (Contraste AAA)

  // Bordes y Divisores (Visibilidad bajo sol)
  borderSubtle: '#DCE5DC',    // Borde 1px obligatorio en tarjetas blancas sobre bgCanvas
  borderFocus: '#174D50',     // Borde 1.5px en inputs activos
  borderError: '#DC2626',     // Borde en estado de error

  // Semántica de Cancha (Estados de Asistencia)
  asistioBg: '#DCFCE7',
  asistioText: '#14532D',
  asistioBorder: '#86EFAC',

  noAsistioBg: '#FEE2E2',
  noAsistioText: '#7F1D1D',
  noAsistioBorder: '#FCA5A5',

  justificadoBg: '#FEF3C7',
  justificadoText: '#78350F',
  justificadoBorder: '#FDE68A',

  // Semántica Bimonetaria y Estados
  usdBg: '#E0F2FE',
  usdText: '#0369A1',
  vesBg: '#F1F5F9',
  vesText: '#334155',
  danger: '#DC2626',          // Error crítico / Deuda vencida
  dangerBg: '#FEE2E2',        // Fondo suave de error / estado inactivo
  warning: '#D97706',         // Advertencia / Pago parcial
  warningBg: '#FEF3C7',       // Fondo suave de advertencia / pendiente
  warningText: '#92400E',     // Texto de contraste sobre warningBg
  warningBorder: '#FDE68A',   // Borde suave de advertencia
  success: '#16A34A',         // Solvente / Éxito
  successBg: '#DCFCE7',       // Fondo suave de éxito / estado activo

  // Superposiciones y Controles sobre Cabecera Oscura
  overlay: 'rgba(28, 36, 32, 0.65)',
  overlayLight: 'rgba(255, 255, 255, 0.14)',
  overlayDark: 'rgba(0, 0, 0, 0.18)',
  headerSubtext: 'rgba(255, 255, 255, 0.85)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
};

export const RADIUS = {
  xs: 4,          // Etiquetas micro y checkboxes
  sm: 8,          // Badges y etiquetas pequeñas
  md: 12,         // Inputs y botones internos
  lg: 16,         // Tarjetas
  xl: 24,         // Modales
  sheet: 32,      // Contenedor inferior del Hero Branding Split y Bottom Sheets
  full: 9999,     // Píldoras y avatares
};

export const TYPOGRAPHY = {
  h1: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  h2: { fontSize: 18, fontWeight: '800' },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 14, fontWeight: '500' },
  caption: { fontSize: 12, fontWeight: '500' },
  badge: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
};

export const SHADOWS = {
  sm: {
    shadowColor: '#174D50',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  card: {
    shadowColor: '#174D50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  floating: {
    shadowColor: '#174D50',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
};
