### Archivo 3: `dmr-stack-design/references/platform-patterns.md`

```markdown
# DMR Stack — Platform Patterns & Screen Archetypes

Patrones obligatorios de arquitectura visual e interacción para mantener coherencia entre todos los productos de **DMR Stack**, tanto en móvil como en web.

## 1. Los 4 Arquetipos Cerrados de Pantalla (Aplicables a Móvil y Web App)

Toda vista operativa pertenece a uno de estos 4 moldes:

1. **`HubScreen` (Inicio / Panel de dominio):** Cabecera (`hero` en Dashboard principal; `compact` en hubs secundarios) + área scrollable con `MetricCard` (3–4 KPIs clave en `tabular-nums`), accesos directos por dominio y resumen de actividad reciente.
2. **`ListCrudScreen` (Gestión de entidades):** Cabecera `compact` + `SearchFilterBar` fija + listado (`FlatList` en móvil con `DataCard`, o tabla administrativa en web) + `StateView` + acción única de creación (`FloatingActionButton` en móvil o botón primario único en la barra de herramientas en web) + `FormModal` + `ConfirmBottomSheet` + `Toast`.
3. **`DetailScreen` (Expediente / Ficha):** Cabecera `compact` + tarjeta resumen con estado principal + selector de secciones/sub-tabs + bloques clave-valor limpios separados por bordes `1px`.
4. **`QuickActionScreen` (Operación rápida: asistencia, caja, cobranza):** Cabecera `compact` + barra de contexto fija (fecha/sesión/tasa) + listado táctil de 1 toque + barra inferior fija de resumen y confirmación.

## 2. Bloques Estructurales Base (Regla de ensamblaje estricto)

Las pantallas se componen exclusivamente de estos bloques reutilizables:

- **`ScreenHeader` (2 variantes estrictas):**
  - `variante="hero"`: exclusiva del Dashboard principal. Usa `heroBg` (`#0A1136` en claro / `#070C29` en oscuro) con bordes inferiores `RADIUS.sheet`, saludo, contexto de organización y controles discretos sobre `overlayLight`.
  - `variante="compact"`: obligatoria en todas las pantallas secundarias. Para respetar el 85 % neutro, usa fondo **`bgSurface`** (`#FFFFFF` en claro / `#111A4A` en oscuro) con borde inferior `1px solid borderSubtle`, botón Volver, título en `textPrimary`, subtítulo en `textSecondary` y `subTabs` opcionales.
- **`SearchFilterBar`:** banda fija bajo `ScreenHeader` (`bgSurface`, borde inferior `borderSubtle`) con buscador (sin contador de caracteres) y filtros (`Select` para 2+ dimensiones o máximo 4 píldoras para un filtro único).
- **`MetricCard`:** tarjeta de KPI limpia (`bgSurface`, borde `1px solid borderSubtle`, número en `tabular-nums`). Siempre vive dentro del flujo de contenido, nunca incrustada encima de la cabecera `hero`.
- **`DataCard` (Estructura estricta de 3 zonas):**
  1. **Cabecera:** avatar de iniciales opcional + título (`15px/700`, 1 línea) + subtítulo (`12px`) + máximo **1 `Badge`** a la derecha.
  2. **Cuerpo:** máximo **2 datos clave** en línea o 2 píldoras limpias (prohibido emojis decorativos o párrafos largos).
  3. **Pie (`borderTopWidth: 1`):** máximo **2 botones**. Cualquier 3ra acción secundaria (ej. Activar/Inactivar) se resuelve tocando el `Badge` o dentro del formulario de edición.
- **`FloatingActionButton` (solo móvil):** botón circular único `+` en `brandAccent` (`#26D3B4`), ícono en `textOnAccent` (`#0A1136`) y sombra `SHADOWS.floating`. Cuando existe en pantalla, queda **prohibido** agregar otro botón `+ Nuevo` en cabecera o cuerpo.
- **`FormModal`:** _Bottom Sheet_ (`RADIUS.sheet` superior) en móvil o diálogo centrado (`max-width: 560px`) en web. Cabecera fija (título + subtítulo + cerrar), cuerpo scrollable con manejo de teclado, banner de error general opcional y pie fijo con máximo 2 botones (`Cancelar` outline + CTA primario específico).
- **`ConfirmBottomSheet` / Diálogo destructivo:** obligatorio antes de eliminar, anular o desactivar registros críticos.
- **`StateView`:** vista única para `loading` (esqueletos con geometría real), `empty` (ícono `textMuted` + explicación + CTA para crear primer registro) y `error` (mensaje claro + botón _Reintentar_).
- **`Toast`:** confirmación no bloqueante (`success | error | warning | info`) alineada con el verbo del CTA ejecutado.

## 3. Reglas específicas para Móvil (Expo / React Native / PWA)

- **Ergonomía:** respetar `SafeAreaView`/`insets`, área táctil mínima `44x44px` (`48px` recomendado en botones e inputs), acciones frecuentes en la zona del pulgar y cero dependencia de `hover`.
- **Navegación Hub & Spoke:** `BottomNavBar` fija con 3 a 5 destinos raíz (siempre ícono + etiqueta corta de 1 palabra). Al entrar a una sub-pantalla (_spoke_), la pestaña padre sigue resaltada en `brandInteractive` (claro) o `brandAccent` (oscuro) con píldora `brandPrimarySoft`.
- **Margen inferior de scroll:** prever siempre el espacio de `BottomNavBar` + `FAB` (`paddingBottom` entre `110px` y `130px` en hubs/listas, y `180px–190px` en `QuickActionScreen` con barra fija inferior) para que ningún registro quede tapado.
- **Datos y formularios:** prohibidas tablas anchas con scroll horizontal (salvo reportes financieros explícitos). Formularios siempre en **1 columna**, etiqueta visible arriba del input, teclado contextual (`numeric`, `decimal-pad`, `email-address`, `phone-pad`) y validación en tiempo real mostrando la `regla` del campo.
- **Actualización:** incluir _pull-to-refresh_ en listados de datos.

## 4. Reglas específicas para Web (Dashboards, Sistemas de Gestión y Sitios)

- **App Shell:** barra lateral izquierda fija/colapsable (`240px–260px`) + barra superior delgada (`56px–64px`) + contenido centrado (`max-width: 1280px–1440px`) sobre `--bg-canvas`. Bajo `1024px`, la barra lateral pasa a _drawer_.
- **Tablas administrativas:** contenedor `--bg-surface`, borde `1px solid var(--border-subtle)`, `border-radius: 12px`, barra de herramientas integrada arriba (buscador izquierda, filtros y CTA único derecha), encabezados fijos en `--bg-subtle`, altura de fila `44px–48px` y números/montos alineados a la derecha con `tabular-nums`. Estados con `Badge` compactos, nunca pintando filas enteras.
- **Formularios web:** ancho máximo `600px–720px`, secciones agrupadas con subtítulos y divisores `1px` (sin cajas dentro de cajas), validación inline en tiempo real bajo el campo afectado.
- **Web corporativa / Landing:** ancho de lectura `< 75ch`. El hero abre con propuesta de valor real y captura/demo real del producto, concentrando la audacia visual en un solo punto.
- **Accesibilidad y CSS:** `:focus-visible` obligatorio (`outline: 2px solid var(--brand-accent); outline-offset: 2px;`), navegación completa por teclado (`Tab`, `Enter`, `Escape`), soporte de `prefers-reduced-motion: reduce` y selectores de baja especificidad para evitar colisiones de márgenes/paddings.
```
