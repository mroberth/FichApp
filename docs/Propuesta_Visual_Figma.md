# Propuesta Visual Móvil en Figma — FichApp (DMR Stack)

Documento de traspaso (*handoff*) del diseño base creado en Figma para retomar el trabajo desde cualquier conversación nueva dentro del repositorio de **FichApp**.

---

## 1. Enlace y Referencias de Figma

- **Archivo Figma:** https://www.figma.com/design/AP3LxXoiJtTfL21vrAltdj
- **`fileKey`:** `AP3LxXoiJtTfL21vrAltdj`
- **Plan de Figma:** Starter (`team::1633566929040482656`) — tener en cuenta el límite de llamadas MCP en plan Starter (priorizar scripts agrupados cuando se edite Figma o trabajar directo en React Native / Expo con el diseño ya aprobado).

### Páginas del archivo
| Página | Node ID | Contenido |
| :--- | :--- | :--- |
| `01 · Piloto Móvil (Admin)` | `0:1` | 7 pantallas móviles (`390×844`) del flujo principal del Administrador |
| `02 · Design System (DMR Stack)` | `2:2` | Tablero de tokens visuales + 7 componentes base reutilizables |

---

## 2. Decisiones Visuales Acordadas

- **Sistema de diseño:** 100% alineado a `frontend/.antigravity/SKILLS/dmr-stack-design/SKILL.md` (`MODE: PRODUCT`).
- **Paleta oficial (Regla 85 / 12 / 3):**
  - Lienzo base: `#F8F9FA` (`bg/canvas`), superficies `#FFFFFF` (`bg/surface`), bordes `1px` `#E2E8F0` (`border/subtle`).
  - Marca primaria / Hero / Tinta: `#0A1136` (Navy).
  - Interacción / Tabs activos / Links: `#008BA5` (Teal).
  - Chispa de marca (3%): `#26D3B4` (Mint — siempre con tinta `#0A1136` encima, nunca blanco).
- **Tipografía:** `Plus Jakarta Sans` (interfaz) y `JetBrains Mono` (referencias bancarias y tasa BCV) con `tabular-nums`.
- **Tema inicial:** Modo Claro (óptimo para legibilidad en cancha al aire libre).
- **Firma de autoría:** `by DMR Stack` discreta en pie de Login y Perfil.
- **Correcciones clave respecto al diseño anterior:** eliminar estética genérica de plantilla, eliminar sopa de tarjetas (agrupar filas con divisores `1px`), jerarquía clara y ergonomía táctil móvil (`44–48px`, `BottomNavBar` flotante, formularios en 1 columna).

---

## 3. Pantallas Ya Diseñadas en Figma (`01 · Piloto Móvil (Admin)`)

| # | Pantalla | Node ID | Arquetipo / Notas |
| :--- | :--- | :--- | :--- |
| 01 | **Login** | `5:6` | Hero Split `#0A1136`, validación reactiva, contadores, aviso lockout, `by DMR Stack` |
| 02 | **Inicio (Dashboard Admin)** | `5:73` | `HubScreen` con cabecera `hero`, 4 KPIs (`MetricCard`), *Atención requerida*, *Accesos rápidos*, `BottomNavBar` (5 pestañas) |
| 03 | **Hub Deportivo** | `6:68` | `HubScreen` con cabecera `compact` neutra, tarjeta de temporada vigente, lista de 4 dominios y resumen Campo/Sala |
| 04 | **Atletas** | `6:183` | `ListCrudScreen` con `SearchFilterBar`, `DataCard` de 3 zonas (máx. 2 acciones), `FAB` menta único y pestaña padre *Deportivo* activa |
| 04b | **Ficha Médica (Sheet)** | `6:311` | `FormModal` Bottom Sheet (`radius: 28px`), 1 columna, selector de grupo sanguíneo, prefijo móvil VE (`0414`) + validación |
| 05 | **Finanzas (USD / VES)** | `7:166` | Sub-tabs (*Cobranzas / Gastos / Políticas*), barra fija Tasa BCV (`1 USD = 41,85 VES`), resumen bimonetario, *Pronto-pago* y *Saldo a favor (Ledger)* |
| 05b | **Registrar Pago Familiar (Sheet)** | `7:282` | `FormModal` con toggle `VES/USD`, conversión congelada BCV, método de caja real, imputación multi-obligación a hermanos y resumen de excedente Ledger |

### Componentes Base en `02 · Design System (DMR Stack)` (`2:2`)
- `BrandLogo` (`3:54`) — *Nota: reemplazar el ícono temporal por el logo oficial propio de FichApp.*
- `StatusBar` (`3:77`), `Badge` (`3:90`), `Button` (`3:99`), `FloatingActionButton` (`3:100`), `MetricCard` (`3:103`), `BottomNavBar` (`3:182`).

---

## 4. Pendientes para Siguientes Iteraciones

### Ajustes solicitados por Roberth sobre el diseño base
- Reemplazar el ícono placeholder actual de `BrandLogo` por el **logo oficial ya diseñado de FichApp**.
- Incorporar detalles visuales personalizados adicionales que Roberth indique en el nuevo chat.

### Pantallas faltantes por diseñar / construir en `frontend/`
- **Rol Administrador:**
  - Estructura del Club (Temporadas, Categorías Campo/Sala y Equipos)
  - Planteles y Cuerpo Técnico (Base, Refuerzos, Dorsales `10B`, Entrenadores)
  - Representantes y Familias (reutilización por cédula y vínculos N:M)
  - Hub de Gestión (Personal y Accesos, Asistencia Global, Auditoría)
  - Sub-vistas de Finanzas (Gastos Operativos, Políticas de Cobranza / Becas, Historial y Reversión)
  - Mi Perfil (sesión, datos de usuario y firma `by DMR Stack`)
- **Rol Entrenador (4 pestañas: Inicio, Planteles, Asistencia, Perfil):**
  - Dashboard de Entrenador (solo sus equipos asignados, sin métricas financieras)
  - Consulta de Planteles y Ficha Médica de emergencia
  - Asistencia Offline-First en cancha (`QuickActionScreen`: pase de lista 1 toque + estado de sincronización SQLite)
- **Tema Oscuro (opcional / fase posterior):** tokens ya definidos en `dmr-stack-design/references/brand-tokens.md`.
