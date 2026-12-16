# DMR Stack — Brand Tokens & Visual DNA

Fuente única de verdad visual para **DMR Stack**. Todo proyecto web o móvil debe importar sus colores, tipografía, espaciados, radios y sombras desde un archivo central de tokens alineado con esta especificación.

## 1. Paleta base de marca

| Token de marca | Hex       | Rol                                                                                |
| :------------- | :-------- | :--------------------------------------------------------------------------------- |
| `dmr-navy`     | `#0A1136` | Autoridad técnica, tinta principal en claro, cabecera hero y lienzo base en oscuro |
| `dmr-teal`     | `#008BA5` | Interacción secundaria, enlaces, tabs activos y transición                         |
| `dmr-mint`     | `#26D3B4` | Chispa de marca (3 %): FAB, foco, indicadores activos y CTA primario en oscuro     |
| `dmr-canvas`   | `#F8F9FA` | Lienzo neutro limpio en modo claro                                                 |

**Regla WCAG crítica sobre `#26D3B4`:**

- Jamás uses texto blanco (`#FFFFFF`) sobre fondo `#26D3B4`. Usa siempre tinta `#0A1136` (contraste > 10:1).
- Jamás uses texto o íconos pequeños `#26D3B4` directamente sobre `#FFFFFF` o `#F8F9FA`. Para texto interactivo en claro usa `#008BA5` o `#0A1136`.

## 2. Tokens semánticos — Modo Claro (Default) y Modo Oscuro (`#0A1136`)

| Token semántico (JS / CSS)                   | Modo Claro (`light`)        | Modo Oscuro (`dark`)        | Uso principal                                          |
| :------------------------------------------- | :-------------------------- | :-------------------------- | :----------------------------------------------------- |
| `bgCanvas` / `--bg-canvas`                   | `#F8F9FA`                   | `#0A1136`                   | Fondo base de pantalla                                 |
| `bgSurface` / `--bg-surface`                 | `#FFFFFF`                   | `#111A4A`                   | Tarjetas, barras, cabeceras compactas, tablas          |
| `bgElevated` / `--bg-elevated`               | `#FFFFFF`                   | `#18235E`                   | Modales, _bottom sheets_, popovers, menús flotantes    |
| `bgSubtle` / `--bg-subtle`                   | `#F1F5F9`                   | `#152054`                   | Inputs inactivos, filas alternas, encabezados de tabla |
| `borderSubtle` / `--border-subtle`           | `#E2E8F0`                   | `#233075`                   | Borde `1px` en tarjetas, divisores y filas             |
| `borderStrong` / `--border-strong`           | `#CBD5E1`                   | `#334494`                   | Bordes de inputs, selects y botones outline            |
| `borderFocus` / `--border-focus`             | `#008BA5`                   | `#26D3B4`                   | Borde `1.5px` / `2px` en inputs enfocados              |
| `textPrimary` / `--text-primary`             | `#0A1136`                   | `#F8F9FA`                   | Títulos, encabezados y montos (prohibido `#000000`)    |
| `textSecondary` / `--text-secondary`         | `#475569`                   | `#B8C2E0`                   | Subtítulos, etiquetas de formulario, descripciones     |
| `textMuted` / `--text-muted`                 | `#64748B`                   | `#7E8BB8`                   | Metadatos, fechas, placeholders, firma de autoría      |
| `brandPrimary` / `--brand-primary`           | `#0A1136`                   | `#26D3B4`                   | Botón CTA principal                                    |
| `brandPrimaryDark` / `--brand-primary-hover` | `#162052`                   | `#1FC2A4`                   | Estado presionado / hover del CTA principal            |
| `textOnPrimary` / `--brand-primary-fg`       | `#FFFFFF`                   | `#0A1136`                   | Texto e íconos sobre botón CTA principal               |
| `brandInteractive` / `--brand-interactive`   | `#008BA5`                   | `#2CC4DF`                   | Links, tabs activos, íconos destacados                 |
| `brandPrimarySoft` / `--brand-tint`          | `#E6F7F5`                   | `rgba(38, 211, 180, 0.14)`  | Fondo suave de ítem seleccionado o badge de marca      |
| `brandAccent` / `--brand-accent`             | `#26D3B4`                   | `#26D3B4`                   | FAB, indicador activo, barra de progreso, foco         |
| `textOnAccent` / `--brand-accent-fg`         | `#0A1136`                   | `#0A1136`                   | Texto/ícono obligatorio sobre `#26D3B4`                |
| `brandAccentSoft` / `--brand-accent-soft`    | `#E6FAF6`                   | `rgba(38, 211, 180, 0.16)`  | Fondo suave para destacados de marca                   |
| `heroBg` / `--hero-bg`                       | `#0A1136`                   | `#070C29`                   | Fondo exclusivo del `ScreenHeader` variante `hero`     |
| `headerSubtext`                              | `rgba(248, 249, 250, 0.82)` | `rgba(248, 249, 250, 0.82)` | Subtítulo sobre cabecera `hero` oscura                 |
| `overlay`                                    | `rgba(10, 17, 54, 0.62)`    | `rgba(4, 7, 24, 0.78)`      | Fondo semitransparente detrás de modales/sheets        |
| `overlayLight`                               | `rgba(255, 255, 255, 0.14)` | `rgba(255, 255, 255, 0.12)` | Controles circulares sobre cabecera `hero`             |
| `overlayDark`                                | `rgba(10, 17, 54, 0.16)`    | `rgba(0, 0, 0, 0.28)`       | Separación sutil sobre superficies oscuras             |

## 3. Estados del sistema (Invariables en `PRODUCT` y `CLIENT`)

Siempre separados del menta de marca (`#26D3B4`) para evitar ambigüedad entre acento de marca y estado de éxito/solvencia.

| Estado                      | Claro (texto / fondo / borde)     | Oscuro (texto / fondo / borde)                                        |
| :-------------------------- | :-------------------------------- | :-------------------------------------------------------------------- |
| **Éxito (`success`)**       | `#15803D` / `#DCFCE7` / `#86EFAC` | `#4ADE80` / `rgba(74, 222, 128, 0.14)` / `rgba(74, 222, 128, 0.35)`   |
| **Advertencia (`warning`)** | `#92400E` / `#FEF3C7` / `#FDE68A` | `#FBBF24` / `rgba(251, 191, 36, 0.14)` / `rgba(251, 191, 36, 0.35)`   |
| **Error (`danger`)**        | `#B91C1C` / `#FEE2E2` / `#FCA5A5` | `#F87171` / `rgba(248, 113, 113, 0.14)` / `rgba(248, 113, 113, 0.35)` |
| **Información (`info`)**    | `#0369A1` / `#E0F2FE` / `#7DD3FC` | `#38BDF8` / `rgba(56, 189, 248, 0.14)` / `rgba(56, 189, 248, 0.35)`   |

## 4. Contrato para `MODE: CLIENT` (Software a medida)

- **Bloqueados (invariables):** `bgCanvas`, `bgSurface`, `bgSubtle`, bordes neutros, estados del sistema, tipografía, espaciados, radios, iconografía y arquetipos.
- **Reemplazables:** `brandPrimary`, `brandPrimaryDark`, `textOnPrimary`, `brandInteractive`, `brandAccent`, `textOnAccent`, `brandPrimarySoft` y `heroBg` por los colores corporativos del cliente (siempre validando contraste WCAG AA).
- En modo claro de cliente, cambia `textPrimary` a `#0F172A` si `#0A1136` choca visualmente con la marca del cliente.

## 5. Tipografía

- **Principal:** `Plus Jakarta Sans` (fallback: `system-ui, -apple-system, sans-serif`).
- **Técnica (solo IDs, referencias, códigos de factura):** `JetBrains Mono` (fallback: `ui-monospace, monospace`).
- **Regla numérica obligatoria:** `font-variant-numeric: tabular-nums` (web) / `fontVariant: ['tabular-nums']` (React Native) en montos, tasas, fechas, porcentajes y tablas.

| Nivel                        | Tamaño      | Line-height | Peso      | Uso                                                                   |
| :--------------------------- | :---------- | :---------- | :-------- | :-------------------------------------------------------------------- |
| `display`                    | `32px–40px` | `1.15`      | `700`     | Solo hero web o bienvenida                                            |
| `h1`                         | `22px–24px` | `1.25`      | `700`     | Título principal de pantalla                                          |
| `h2`                         | `18px–20px` | `1.3`       | `700`     | Títulos de sección o modales                                          |
| `sectionTitle` / `cardTitle` | `15px–16px` | `1.35`      | `600–700` | Encabezados de sección o `DataCard`                                   |
| `body`                       | `14px–15px` | `1.5`       | `400–500` | Texto principal y celdas                                              |
| `label`                      | `13px`      | `1.4`       | `500–600` | Etiquetas de formulario y botones                                     |
| `caption`                    | `12px`      | `1.4`       | `500`     | Metadatos, fechas, ayudas                                             |
| `badge`                      | `11px`      | `1.2`       | `700`     | Badges compactos (nunca menor a `11px` por legibilidad en exteriores) |

## 6. Espaciado, radios diferenciados e iconografía

- **Espaciado (`SPACING`, múltiplos estrictos de `4px`):** `xs: 4`, `sm: 8`, `md: 12`, `base: 16`, `lg: 20`, `xl: 24`, `xxl: 32`.
- **Radios de borde (`RADIUS`) diferenciados por plataforma:**

| Elemento                                            | Web (`px`) | Móvil (`px`) |
| :-------------------------------------------------- | :--------- | :----------- |
| `xs` (checkboxes, micro-etiquetas)                  | `4`        | `4`          |
| `sm` (badges, chips de estado)                      | `6`        | `8`          |
| `md` (botones, inputs, selects)                     | `8`        | `12`         |
| `lg` (tarjetas, paneles, `DataCard`)                | `12`       | `16`         |
| `xl` (modales, diálogos)                            | `16`       | `24`         |
| `sheet` (_bottom sheets_, borde inferior de `hero`) | `16`       | `28`         |
| `full` (avatares, píldoras, botones circulares)     | `9999`     | `9999`       |

- **Sombras teñidas con `#0A1136` (nunca negro `#000000`):**
  - Web (solo flotantes/modales): `0 10px 28px -10px rgba(10, 17, 54, 0.18)` (claro) / `0 12px 32px -8px rgba(4, 7, 24, 0.55)` (oscuro).
  - Móvil (`SHADOWS` en React Native): `shadowColor: '#0A1136'` con niveles `sm` (`opacity: 0.04, radius: 6, elevation: 1`), `card` (`opacity: 0.06, radius: 10, elevation: 2`), `floating` (`opacity: 0.14, radius: 18, elevation: 6`).
- **Iconografía:** **Lucide** (`lucide-react` / `lucide-react-native` o catálogo SVG centralizado en `Icons.js`), trazo uniforme `1.75px`. Tamaños: `16px` inline, `20px` botones/inputs, `24px` navegación.

## 7. Firma de autoría DMR Stack

| Modo      | Texto exacto                 | Ubicación permitida                                      |
| :-------- | :--------------------------- | :------------------------------------------------------- |
| `PRODUCT` | `by DMR Stack`               | _Splash_, pie de Login y sección _Mi Perfil / Acerca de_ |
| `CLIENT`  | `Desarrollado por DMR Stack` | Pie discreto de Login y _Configuración / Acerca de_      |

Estilo: `12px`, peso `500`, color `textMuted`. Nunca compite con el logo del producto o del cliente.

## 8. Plantillas base listas para implementar

### CSS (Web — Light + Dark)

```css
:root {
  --bg-canvas: #f8f9fa;
  --bg-surface: #ffffff;
  --bg-elevated: #ffffff;
  --bg-subtle: #f1f5f9;
  --border-subtle: #e2e8f0;
  --border-strong: #cbd5e1;
  --border-focus: #008ba5;
  --text-primary: #0a1136;
  --text-secondary: #475569;
  --text-muted: #64748b;
  --brand-primary: #0a1136;
  --brand-primary-hover: #162052;
  --brand-primary-fg: #ffffff;
  --brand-interactive: #008ba5;
  --brand-accent: #26d3b4;
  --brand-accent-fg: #0a1136;
  --brand-tint: #e6f7f5;
  --hero-bg: #0a1136;
  --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}

[data-theme="dark"] {
  --bg-canvas: #0a1136;
  --bg-surface: #111a4a;
  --bg-elevated: #18235e;
  --bg-subtle: #152054;
  --border-subtle: #233075;
  --border-strong: #334494;
  --border-focus: #26d3b4;
  --text-primary: #f8f9fa;
  --text-secondary: #b8c2e0;
  --text-muted: #7e8bb8;
  --brand-primary: #26d3b4;
  --brand-primary-hover: #1fc2a4;
  --brand-primary-fg: #0a1136;
  --brand-interactive: #2cc4df;
  --brand-accent: #26d3b4;
  --brand-accent-fg: #0a1136;
  --brand-tint: rgba(38, 211, 180, 0.14);
  --hero-bg: #070c29;
}
```

### JS/TS (React Native / Expo — Estructura dual compatible)

```javascript
export const LIGHT_COLORS = {
  bgCanvas: "#F8F9FA",
  bgSurface: "#FFFFFF",
  bgElevated: "#FFFFFF",
  bgSubtle: "#F1F5F9",
  brandPrimary: "#0A1136",
  brandPrimaryDark: "#162052",
  brandPrimarySoft: "#E6F7F5",
  brandInteractive: "#008BA5",
  brandAccent: "#26D3B4",
  brandAccentSoft: "#E6FAF6",
  heroBg: "#0A1136",
  textPrimary: "#0A1136",
  textSecondary: "#475569",
  textMuted: "#64748B",
  textOnPrimary: "#FFFFFF",
  textOnAccent: "#0A1136",
  borderSubtle: "#E2E8F0",
  borderStrong: "#CBD5E1",
  borderFocus: "#008BA5",
  borderError: "#DC2626",
  success: "#15803D",
  successBg: "#DCFCE7",
  warning: "#D97706",
  warningBg: "#FEF3C7",
  warningText: "#92400E",
  danger: "#DC2626",
  dangerBg: "#FEE2E2",
  info: "#0369A1",
  infoBg: "#E0F2FE",
  overlay: "rgba(10, 17, 54, 0.62)",
  overlayLight: "rgba(255, 255, 255, 0.14)",
  overlayDark: "rgba(10, 17, 54, 0.16)",
  headerSubtext: "rgba(248, 249, 250, 0.82)",
};

export const DARK_COLORS = {
  bgCanvas: "#0A1136",
  bgSurface: "#111A4A",
  bgElevated: "#18235E",
  bgSubtle: "#152054",
  brandPrimary: "#26D3B4",
  brandPrimaryDark: "#1FC2A4",
  brandPrimarySoft: "rgba(38, 211, 180, 0.14)",
  brandInteractive: "#2CC4DF",
  brandAccent: "#26D3B4",
  brandAccentSoft: "rgba(38, 211, 180, 0.16)",
  heroBg: "#070C29",
  textPrimary: "#F8F9FA",
  textSecondary: "#B8C2E0",
  textMuted: "#7E8BB8",
  textOnPrimary: "#0A1136",
  textOnAccent: "#0A1136",
  borderSubtle: "#233075",
  borderStrong: "#334494",
  borderFocus: "#26D3B4",
  borderError: "#F87171",
  success: "#4ADE80",
  successBg: "rgba(74, 222, 128, 0.14)",
  warning: "#FBBF24",
  warningBg: "rgba(251, 191, 36, 0.14)",
  warningText: "#FDE68A",
  danger: "#F87171",
  dangerBg: "rgba(248, 113, 113, 0.14)",
  info: "#38BDF8",
  infoBg: "rgba(56, 189, 248, 0.14)",
  overlay: "rgba(4, 7, 24, 0.78)",
  overlayLight: "rgba(255, 255, 255, 0.12)",
  overlayDark: "rgba(0, 0, 0, 0.28)",
  headerSubtext: "rgba(248, 249, 250, 0.82)",
};
```
