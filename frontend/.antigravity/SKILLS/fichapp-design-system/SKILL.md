# 🎨 Skills_Frontend.md — Sistema de Diseño UI/UX y Runbook Móvil (FichApp)

Este documento es el manual estricto de diseño visual, ergonomía UX y construcción de interfaces en **React Native 0.88 + Expo SDK 58 (JavaScript puro)**[cite: 3]. El agente tiene prohibido improvisar colores, espaciados o patrones fuera de esta guía.

---

## 1. Identidad Visual y Psicología del Color

FichApp utiliza un **Light Theme Orgánico de Alto Contraste**, diseñado para ser legible tanto bajo luz solar directa en una cancha de fútbol como en oficinas administrativas.

### 1.1 Regla del 60-30-10 Cromatico
- **60% Superficies Orgánicas (`#F3F6F2` y `#FFFFFF`):** Nunca usar gris neutro muerto (`#F0F0F0` o `#E5E5E5`). El fondo base tiene un micro-subtono salvia/césped (`#F3F6F2`) que reduce el deslumbramiento al aire libre y hace resaltar las tarjetas blancas (`#FFFFFF`).
- **30% Estructura Institucional (`#174D50` y `#1C2420`):** El Azul Petróleo Profundo (`#174D50`) aporta autoridad financiera y contraste en cabeceras (*Hero Split*), barras activas y botones primarios.
- **10% Chispa Deportiva (`#B9E44A`):** El Verde Lima Cinético (`#B9E44A`) se reserva exclusivamente para puntos focales: indicadores de progreso, *badges* de temporada activa, detalles sobre fondo `#174D50` y acentos de éxito. **REGLA WCAG:** Jamás colocar texto blanco sobre fondo `#B9E44A`; sobre lima siempre se usa texto `#174D50` o `#1C2420`.

---

## 2. Receta Base: `src/theme/tokens.js`

Todo componente debe importar sus valores de este archivo. **PROHIBIDO** escribir códigos hexadecimales sueltos en los archivos de pantallas.

```javascript
// src/theme/tokens.js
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

  // Semántica Bimonetaria y Financiera
  usdBg: '#E0F2FE',           // Identificador visual para Dólares (USD)
  usdText: '#0369A1',
  vesBg: '#F1F5F9',           // Identificador visual para Bolívares (VES)
  vesText: '#334155',
  danger: '#DC2626',          // Deuda vencida / Error crítico
  dangerBg: '#FEE2E2',        // Fondo suave de error / estado inactivo
  warning: '#D97706',         // Pago parcial / Certificado médico por vencer
  warningBg: '#FEF3C7',       // Fondo suave de advertencia / pendiente
  warningText: '#92400E',     // Texto de contraste sobre warningBg
  success: '#16A34A',         // Solvente / Sincronizado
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
  lg: 16,         // Tarjetas de jugadores y pagos
  xl: 24,         // Modales y diálogos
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
  // Sombra teñida con el tono petróleo (nunca usar negro puro #000)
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
```

---

## 3. Bloques Estructurales Base (Obligatorios)

**Regla de ensamblaje estricto:** Toda pantalla en `src/screens/` debe construirse exclusivamente componiendo estos bloques de `src/components/`. Queda **prohibido** definir `<Modal>` crudos, `<Svg>` sueltos, tarjetas con estilos manuales o estados vacíos ad-hoc dentro de una pantalla.

1. **`Icons.js`:** Catálogo único de íconos SVG parametrizados por `size` y `color`.
2. **`ScreenHeader`:** Cabecera institucional única con 2 variantes estrictas:
   - `variante="hero"`: Exclusiva de `DashboardScreen` (bordes inferiores `RADIUS.sheet`, saludo, insignia de rol, píldora tenant, slot opcional `contextoHero` `{ texto, variante, icono }` y botón circular salir).
   - `variante="compact"`: Obligatoria en todas las demás pantallas (bordes inferiores `RADIUS.lg`, botón circular `38x38` Volver a la izquierda, `titulo` + `subtitulo` en `brandPrimarySoft`, botón `38x38` Salir a la derecha y slot opcional `subTabs` debajo).
3. **`SearchFilterBar`:** Banda fija bajo el `ScreenHeader` (`bgSurface`, borde inferior `borderSubtle`) para buscador (`Input` con `mostrarContador={false}`) y filtros (`Select` para 2+ dimensiones o máximo 4 píldoras para un filtro único).
4. **`MetricCard`:** Tarjeta de KPI uniforme (colocada dentro del área scrollable, nunca incrustada en la cabecera oscura).
5. **`Badge`:** Etiqueta de estado cerrada por variantes (`success`, `warning`, `danger`, `primary`, `neutral`) con `onPress` opcional para alternar estados.
6. **`DataCard`:** Tarjeta única de listado dividida en **3 zonas estrictas**:
   - **Cabecera:** Avatar de iniciales opcional + título (`15px/700`, 1 línea) + subtítulo (`12px`) + máximo 1 `Badge` de estado a la derecha.
   - **Cuerpo:** Máximo 2 datos clave en línea o máximo 2 píldoras informativas limpias (sin emojis decorativos ni párrafos).
   - **Pie (`borderTopWidth: 1`):** Máximo **2 botones**. Si existe una 3ra acción secundaria (ej. Activar/Inactivar), se ejecuta tocando el `Badge` de estado o dentro del `FormModal` de edición.
7. **`FloatingActionButton`:** Botón único `+` en `brandAccent` (`#B9E44A`), icono en `textOnAccent` (`#174D50`), `SHADOWS.floating`, `bottom: 112`, `right: 20`. Cuando existe en pantalla, quedan **prohibidos** botones `+ Nuevo` duplicados en el cuerpo.
8. **`FormModal`:** Único modal de formulario tipo Bottom Sheet (`RADIUS.sheet` superior, overlay `COLORS.overlay`, cabecera fija con título + subtítulo + `✕`, cuerpo con `KeyboardAwareScrollView`, banner de error opcional y pie fijo con 2 `Button`: `Cancelar` + `Guardar`).
9. **`ToggleCheck`:** Interruptor/casilla única para opciones booleanas dentro de formularios.
10. **`StateView`:** Vista unificada para estados `loading`, `empty` y `error` (con botón "Reintentar" o CTA opcional).

---

## 4. Los 4 Arquetipos de Pantalla (Moldes Cerrados)

1. **`HubScreen`** *(Dashboard, Mi Perfil)*: `ScreenHeader` (`hero` o `compact`) + `ScrollView` (`paddingBottom: 110`) con `MetricCard`, tarjetas de navegación y bloques clave-valor.
2. **`ListCrudScreen`** *(Personal, Estructura del Club, Atletas, Representantes)*: `ScreenHeader` (`compact`) + `SearchFilterBar` fija + `FlatList` (`paddingBottom: 130`, `ListHeaderComponent` opcional para métricas, `DataCard`, `StateView`) + `FloatingActionButton` + `FormModal` + `ConfirmBottomSheet` + `Toast`.
3. **`DetailScreen`** *(Expedientes de Atleta / Familia / Deuda)*: `ScreenHeader` (`compact`) + `ScrollView` (`paddingBottom: 120`) con tarjeta resumen, selector de secciones y tarjetas clave-valor.
4. **`QuickActionScreen`** *(Asistencia en cancha, Cobranzas bimonetarias)*: `ScreenHeader` (`compact`) + barra de contexto fija + `FlatList` táctil de 1 toque (`paddingBottom: 190`) + barra inferior fija de resumen/confirmación encima de `BottomNavBar`.

---

## 5. Contrato Único de Props (Español) y Reglas de Uso

- **`Button`:** `titulo`, `onPress`, `variante` (`'primary' | 'outline'`), `cargando`, `deshabilitado`, `style`.
- **`Input`:** `label`, `value`, `onChangeText`, `placeholder`, `error`, `aviso`, `regla`, `maxLength`, `keyboardType`, `secureTextEntry`, `autoCapitalize`, `editable`, `mostrarContador`, `style`.
  - `mostrarContador={true}` es obligatorio en formularios; `mostrarContador={false}` solo en buscadores o inputs compuestos con contador externo.
  - **Validación en tiempo real obligatoria:** Todo `Input` en formularios debe declarar su `regla` visible y validar en tiempo real al escribir, mostrando el `error` inmediatamente sin esperar al envío del formulario.
- **`CalendarPickerModal`:** Selector mensual con cambio rápido por **Año** y **Mes** mediante cuadrícula, más límites opcionales (`anioMinimo`, `anioMaximo`, `fechaMinima`, `fechaMaxima`, `anioInicialDefecto`).
- **`Toast`:** `visible`, `mensaje`, `tipo` (`'success' | 'error' | 'warning' | 'info'`), `onCerrar`.
- **`ConfirmBottomSheet`:** `visible`, `titulo`, `mensaje`, `textoConfirmar`, `textoCancelar`, `esDestructivo`, `cargando`, `onConfirmar`, `onCancelar`.
- **`ScreenHeader`:** `variante` (`'hero' | 'compact'`), `titulo`, `subtitulo`, `superTitulo`, `etiquetaRol`, `nombreAcademia`, `contextoHero`, `onVolver`, `onCerrarSesion`, `accionDerecha`, `subTabs`, `subTabActiva`, `onCambiarSubTab`, `style`.
- **`FormModal`:** `visible`, `titulo`, `subtitulo`, `textoGuardar`, `cargando`, `deshabilitadoGuardar`, `errorGeneral`, `onGuardar`, `onCerrar`, `children`.