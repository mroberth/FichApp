# 🧠 Memory.md — Decisiones Cerradas, Estado del Plan y Preferencias

Este documento registra los acuerdos técnicos definitivos y el progreso actual del proyecto. **No reabrir debates sobre puntos aquí cerrados.**

---

## 1. Decisiones Técnicas Cerradas (Inmutables)

1. **Convención de Base de Datos:**
   - Base de datos en PostgreSQL 16+ con esquemas `seguridad` y `negocio`.
   - Nombres de tablas en **singular** (`usuario`, `jugador`, `pago`).
   - Claves foráneas obligatoriamente con prefijo `id_` (`id_academia`, `id_usuario`, `id_jugador`).
   - El timestamp `actualizado_en` se maneja exclusivamente por trigger interno de BD (`seguridad.actualizar_timestamp()`).

2. **Manejo de Rate Limit:**
   - El `RateLimitMiddleware` opera como middleware **global por método HTTP** (GET más permisivo, WRITE más estricto).
   - El `RateLimitService` se inyecta en el servicio de negocio únicamente para operaciones reactivas específicas (como registrar intentos fallidos de contraseña en `AuthService`).

3. **Cero ORM y Controladores sin Clases:**
   - Los controladores en `app/Controllers/` son archivos PHP con funciones directas despachadoras; no se instancian clases de controlador.
   - Todo acceso a datos se hace a través de consultas SQL preparadas con PDO nativo dentro de clases en `app/Repositories/`.

4. **Reglas de Dominio Deportivo y Financiero:**
   - La ficha médica es una relación 1:0..1 (`negocio.ficha_medica`) independiente de la tabla `negocio.jugador`.
   - Los dorsales son `VARCHAR(5)` para soportar casos como `10` y `10B`.
   - Las deudas no tienen columna de saldo estático; se leen desde la vista contable `negocio.v_estado_obligacion`.
   - El saldo a favor es un Libro Mayor (`negocio.movimiento_saldo_favor`), nunca un método de pago.
   - El pronto-pago es opcional por academia (`aplica_pronto_pago`) y soporta abonos fraccionados.

5. **Reglas de Interfaz Móvil y Ergonomía (Frontend):**
   - Validación asíncrona reactiva: Debounce (400ms) contra `/api/v1/usuarios/disponibilidad` para unicidad en tiempo real (cédula, usuario, correo y teléfono).
   - Teléfonos en Venezuela: Manejo obligatorio de prefijos oficiales (`0412`, `0422`, `0414`, `0424`, `0416`, `0426`) + 7 dígitos numéricos de abonado (11 dígitos totales).
   - Longitud de datos personales: `nombre` y `apellido` limitados estrictamente a 50 caracteres alfabéticos (`sanitizarSoloTexto`).
   - Regla universal de contador en inputs: Todos los inputs de texto y numéricos muestran obligatoriamente el conteo de caracteres y límite (`longitud/limite`), activo por defecto (`mostrarContador = true`) en `Input.js`.
   - Ergonomía táctil en Android: `BottomNavBar` flotante con `useSafeAreaInsets()`, pestaña activa ovalada (`borderRadius: 20`, `overflow: 'hidden'`), y botón flotante (+) en `bottom: 112`.
   - Confirmación y notificaciones institucionales: Cero alertas nativas del sistema (`Alert.alert`); uso exclusivo de `ConfirmBottomSheet` para acciones destructivas/cambios de estado y `Toast` flotante para retroalimentación.
   - Selectores desplegables ergonómicos: Uso del componente reutilizable `Select.js` para tipos de documento (`V`, `E`, `P`, `J`) y prefijos de telefonía móvil (`0412`, `0422`, `0414`, `0424`, `0416`, `0426`) en sustitución de botones segmentados o scrolls horizontales recortados, optimizando el espacio en pantalla.
   - Estrategia anti-sobrecarga de red y caché en memoria: Caché gestionada con **TanStack Query** (`staleTime: 60s`, sin reintentos en `4xx`), auto-invalidación en mutaciones, `queryClient.clear()` en cierre/expiración de sesión y filtrado local en custom hooks (`useUsuarios`) para prevenir bloqueos por Rate Limit (HTTP 429).

6. **Arquitectura Estructural y Estandarización UI/UX (Frontend v2):**
   - **4 Arquetipos cerrados:** Toda pantalla nueva o refactorizada debe seguir uno de estos moldes: `HubScreen`, `ListCrudScreen`, `DetailScreen` o `QuickActionScreen`.
   - **Bloques estructurales obligatorios (`src/shared/components/`):** Toda pantalla se ensambla componiendo `ScreenHeader` (`hero` | `compact`), `SearchFilterBar`, `DataCard`, `MetricCard`, `Badge`, `FloatingActionButton`, `FormModal`, `Select`, `DatePicker`, `ToggleCheck`, `StateView`, `ConfirmBottomSheet`, `Toast`, `BrandLogo`, `Input`, `Button`, `BottomNavBar` e íconos **`lucide-react-native`** (trazo `1.75px`). Prohibido reescribir `<Modal>`, `<Svg>`, tarjetas o estados vacíos dentro de `src/features/*/screens/`.
   - **Densidad y acciones de `DataCard`:** Estructura de 3 zonas con máximo 2 datos clave visibles y máximo **2 botones** en el pie. Toda 3ra acción secundaria (como Activar/Inactivar) vive tocando el `Badge` de estado o dentro del `FormModal` de edición.
   - **Identidad visual FichApp sobre esqueleto DMR Stack:** Base neutra DMR Stack (`#F8F9FA`, `#FFFFFF`, `#E2E8F0`, texto `#0A1136`), tipografía `Plus Jakarta Sans` + `JetBrains Mono` con `tabular-nums`, radios móviles (`sheet: 28`), sombras teñidas con `#0A1136`, firma `by DMR Stack` en pie de `Perfil` (y pie personalizado DMR Stack en `LoginScreen`); paleta de marca propia **Azul Estadio** (`heroBg: #102A63`, `brandPrimary: #14357A`, `brandPrimaryDark: #102A63`, `brandInteractive: #008BA5`, `brandAccent: #26D3B4`, `brandPrimarySoft: #E8F2FC`) con logo oficial `frontend/assets/fichapp-sin-fondo.png` (y variante `fichapp-logo-oscuro.png` para fondo oscuro).
   - **Arquitectura Frontend definitiva (Reinicio limpio Expo SDK 58):** **Feature-Based** (`src/features/<modulo>/` con `services/`, `validators/`, `hooks/`, `context/`, `components/`, `screens/` + `src/shared/` para `theme/`, `api/`, `storage/`, `components/`), enrutamiento por archivos con **Expo Router (`app/`)**, caché y estado de servidor con **TanStack Query (`@tanstack/react-query`)** y estado global de cliente en **React Context** (`ThemeContext`, `AuthContext`). JavaScript puro (`.js`), cero TypeScript.
   - **Validación del Login (`src/features/auth/validators/loginValidator.js`):** `nombre_usuario` entre `3` y `20` caracteres sin espacios; `clave` entre `8` y `32` caracteres sin espacios con mayúscula, minúscula, número y carácter especial. Además, `LoginScreen` soporta **"Recordar mi usuario"** (`sessionStorage`) + autocompletado nativo (`importantForAutofill="yes"`, `autoComplete="current-password"`).
   - **Cabeceras (`ScreenHeader`):** `variante="hero"` (`heroBg: #102A63`) exclusiva de `DashboardScreen` (con `numberOfLines={2}` y `adjustsFontSizeToFit` para nombres largos); `variante="compact"` neutra (`bgSurface`, borde `borderSubtle`, `SHADOWS.sm`, botón Volver circular o `indicadorMarca` vertical en `brandInteractive` para Hubs raíz), con `StatusBar` sincronizado en `app/(app)/_layout.js`.
   - **Creación única:** Cuando una pantalla usa `FloatingActionButton` (`brandAccent: #26D3B4` con ícono `textOnAccent: #0A1136` y `SHADOWS.floating`), quedan prohibidos los botones `+ Nuevo` duplicados en el cuerpo o cabecera.
   - **Cero valores literales y contrato único en español:** Prohibido usar colores hexadecimales, `rgba(...)` o estilos de sombra fuera de `src/shared/theme/tokens.js` (consumido con `useTheme()`). Todos los componentes comparten un contrato único de props en español (`etiqueta`, `valor`, `titulo`, `variante`, `onCerrar`, etc.).
   - **Validación en tiempo real y reglas visibles en inputs:** Todo `Input` de formulario muestra su `regla` y valida en cada cambio (`onChangeText`), desplegando errores al instante y bloqueando el botón de guardado en `FormModal` mientras existan campos inválidos o verificaciones en curso.
   - **Edición completa de personal (`PUT /api/v1/usuarios/{id}`):** El administrador puede editar también `tipo_cedula`, `cedula` y `nombre_usuario` (validado en backend con `ActualizarUsuarioDTO` y `UsuarioService`, verificando unicidad por academia y auditando el cambio).
   - **Reglas de temporadas deportivas (estándar FVF Venezuela):** Cada año calendario se divide exclusivamente en `apertura` (primer semestre, ene–jun) y `clausura` (segundo semestre, jul–dic). El nombre se genera automáticamente (`Torneo Apertura {anio}` / `Torneo Clausura {anio}`) tanto en frontend como en `CrearTemporadaDTO` / `ActualizarTemporadaDTO` para evitar redundancia y duplicados. No se admiten torneos anteriores al año en curso ni fechas de inicio previas al `01/01/{anio_actual}`; la selección de fechas usa el componente reutilizable `DatePicker`.
   - **Reglas de identidad y vínculos familiares (Venezuela):** Documentos de identidad limitados a `5–8` dígitos numéricos para `V/E` y `5–9` para `J` (RIF) / `P` (alfanumérico), centralizados en `usuarioValidator.js` (`obtenerMaxCedula`, `obtenerReglaCedula`) y replicados en los DTOs PHP. En vínculos familiares (`negocio.jugador_representante`), cada atleta admite como máximo **una `madre`** y **un `padre`** (validado en backend y preventivamente en frontend).
   - **Reglas de planteles y posiciones:** Los dorsales son `VARCHAR(5)` alfanuméricos en mayúsculas (`10`, `10B`); las posiciones tácticas usan catálogo fijo (`Portero`, `Defensa`, `Mediocampista`, `Delantero`) tanto en frontend como en `AsignarJugadorEquipoDTO`.
   - **Reglas de categorías y año base (`negocio.categoria`):** Fórmula oficial `sub = anio_actual - anio_base + 1` (ej. en `2026`: año base `2015` = cumplen 11 años → `Sub-12`; `2016` = cumplen 10 años → `Sub-11`). El formulario (`CategoriaFormModal`) usa un `Select` buscable con la equivalencia visible (`2015 · Sub-12`), autocompleta el nombre al elegir año base (manteniendo sufijos opcionales como `Sub-12 A` y categorías abiertas como `Libre`), `CrearCategoriaDTO` exige coherencia y `CategoriaService::actualizar()` la exige solo cuando cambian `nombre` o `anio_base`. Al cambiar el año calendario, **nunca** se mutan solas ni se bloquea la app: `Dashboard` y `Estructura → Categorías` muestran un aviso no bloqueante + `TransicionCategoriasModal` para **Promover** (orden descendente para evitar colisiones `409`) o **Archivar y crear** (renombra la anterior a `{anio_base} {nombre}` e inactiva para liberar el nombre limpio del nuevo ciclo).
   - **Reglas de inscripción de atletas (`negocio.jugador`):** Edad permitida de 3 a 80 años cumplidos y prohibición estricta de duplicar cédulas contra otros atletas (`negocio.jugador`) o contra personal de la academia (`seguridad.usuario`).
   - **Aislamiento de Dashboard por rol (`useDashboard.js`):** El rol `entrenador` nunca invoca rutas protegidas con `AdminMiddleware` (como `/api/v1/usuarios` ni `/api/v1/finanzas/*`) ni visualiza métricas financieras o de nómina. El Hero del Dashboard muestra saludo horario + nombre en pequeño, nombre de academia en grande, píldora de temporada activa y botones de Notificaciones (`Bell`) y Cerrar sesión (`LogOut`). El Administrador visualiza 4 `MetricCard` (Atletas, Equipos, Entrenadores, Recaudado mes), franja de **Tasa oficial BCV vigente**, *Atención requerida* y 3 botones en fila de *Accesos rápidos* (`Registrar pago`, `Nuevo atleta`, `Planteles`).
   - **Formato global de fechas Venezuela (`src/shared/utils/dateFormatter.js`):** Toda la app normaliza `timestamptz` de PostgreSQL (compatible con Hermes) y muestra fechas en `DD-MM-YYYY` y fecha/hora en `DD-MM-YYYY   ·   HH:MM`. `FormModal` soporta `ocultarCancelar` para modales informativos de botón único (`Cerrar`).
   - **Pie corporativo unificado:** Login (`DMR Stack | Todos los derechos reservados.`) y Perfil (`FichApp · DMR Stack | Todos los derechos reservados.`).
   - **Reglas del Motor Financiero y Cobranzas (Fase 5):** Vista `negocio.v_estado_obligacion` parcheada con subconsultas independientes (sin producto cartesiano, restando `tipo_ajuste = 'reversion'` y descontando consumos netos `consumo_obligacion - reversion_consumo` de `negocio.movimiento_saldo_favor`). Tasa BCV soporta carga manual y sincronización externa vía `BCV_API_URL` (`Env::obtener`), con bloqueo diario (`America/Caracas`) en backend y frontend para evitar re-consultas redundantes si ya fue sincronizada hoy. Los pagos se vinculan estrictamente a `negocio.representante` (conciliación familiar y ledger). `RegistrarPagoModal` integra conversor rápido USD→VES, auto-cálculo de deuda familiar y validación por campos tocados (sin marcar errores en rojo al abrir). El consumo de saldo a favor suma junto con imputaciones de caja dentro del plazo para otorgar pronto-pago fraccionado. Reversiones no destructivas bloquean anular un pago si su excedente de saldo a favor ya fue consumido.
   - **Reglas de asistencia Offline-First (Fase 4):** Persistencia local acotada en `expo-sqlite` (`cache_equipos`, `cache_plantel`, `sesiones_locales`, `registros_locales` con fallback web), precarga automática en segundo plano de todos los planteles del entrenador al abrir Asistencia con red, detección de conectividad vía `@react-native-community/netinfo` con auto-sincronización al reconectar y reconciliación idempotente por UUID y `(id_academia, id_equipo, fecha)` en `POST /api/v1/asistencias/sincronizar`. Incluye selector de hora reutilizable `TimePicker` (`src/shared/components/TimePicker.js`).
   - **Navegación definitiva por Dominios de Negocio (Hub & Spoke):** La `BottomNavBar` (`app/(app)/_layout.js`) queda congelada por dominios sin agregar nuevas pestañas raíz:
     - **Administrador de academia (5 pestañas raíz):** `Inicio` (`index`), `Deportivo` (`deportivo` $\rightarrow$ Estructura del Club, Planteles y Cuerpo Técnico, Atletas y Ficha Médica, Representantes y Familias), `Finanzas` (`finanzas` $\rightarrow$ Configuración BCV/Políticas/Becas, Obligaciones, Cobros/Saldo a Favor, Egresos), `Gestión` (`gestion` $\rightarrow$ Personal y Accesos, Asistencia Global, Bitácora de Auditoría) y `Perfil` (`perfil`).
     - **Entrenador (4 pestañas raíz):** `Inicio` (`index`), `Planteles` (`deportivo` $\rightarrow$ consulta de sus equipos asignados, dorsales y ficha médica de emergencia), `Asistencia` (`asistencia` $\rightarrow$ Fase 4 Offline-First) y `Perfil` (`perfil`).
     - **Superadministrador global (`id_academia = NULL`, 4 pestañas raíz):** `Inicio` (`index` $\rightarrow$ `BackofficeDashboardScreen` con KPIs globales SaaS), `Academias` (`academias` $\rightarrow$ `academia-detalle` con CRUD de academias, aprovisionamiento de admins y reset de clave), `Auditoría` (`auditoria-global` cross-tenant filtrable por academia) y `Perfil` (`perfil`).
     - Al entrar desde un Hub (`deportivo` o `gestion`) a una sub-pantalla (*spoke*, ej. `personal`), `BottomNavBar` conserva resaltada la pestaña padre mediante `mapaPadres` y `ScreenHeader` (`onVolver`) retorna al Hub padre.

---

## 2. Estado del Plan de Trabajo

- [x] **Fase 0: Base de Datos**
  - [x] Esquema relacional desplegado en local (`fichapp_db`, esquemas `seguridad` y `negocio`).
  - [x] Especificación de Requisitos Funcionales (`docs/Requisitos_funcionales.md`).
  - [x] Especificación de Requisitos No Funcionales (`docs/Requisitos_no_funcionales.md`).
- [x] **Fases 1, 2 y 3 — Backend PHP 8.5 (COMPLETADO hasta Módulo Deportivo)**
  - [x] Core, Middlewares, Autenticación (`/api/v1/auth/...`) y Auditoría (`seguridad`).
  - [x] Personal / Usuarios (`/api/v1/usuarios/...`, incluyendo edición de `tipo_cedula`, `cedula` y `nombre_usuario` en `ActualizarUsuarioDTO` + `UsuarioService`).
  - [x] Estructura Base del Club (`/api/v1/temporadas`, `/api/v1/categorias`, `/api/v1/equipos`).
  - [x] Atletas y Ficha Médica (`/api/v1/jugadores/...`).
  - [x] Representantes y Vínculos Familiares (`/api/v1/representantes/...`, `/api/v1/jugadores/{id}/representantes`).
  - [x] Planteles y Cuerpo Técnico (`/api/v1/equipos/{id}/jugadores`, `/cuerpo-tecnico`, `/api/v1/mis-equipos`).
  - [x] Pruebas unitarias PHPUnit y colecciones Postman en `backend/tests/`.
- [x] **Reconstrucción Frontend v2 — Core, Seguridad y Hub Deportivo (Expo SDK 58 · Feature-Based + Expo Router + TanStack Query)**
  - [x] **Módulo 0 — Base y Configuración:** `package.json`, `app.json`, `tokens.js` (Azul Estadio + DMR Stack), `ThemeContext`, `sessionStorage`, `httpClient`, `queryClient`, `BrandLogo`, `Input`, `Button`, `Toast`, `Badge`, `MetricCard`, `ScreenHeader`, `StateView`, `ConfirmBottomSheet`, `BottomNavBar`, `Select` (con soporte `buscable` + `FlatList`), `DatePicker`, `SearchFilterBar`, `DataCard`, `FloatingActionButton`, `FormModal` (ajuste exacto de teclado Android), `ToggleCheck`.
  - [x] **Módulo 1 — Autenticación (`src/features/auth/`):** `authService`, `loginValidator` (3–20 usuario, 8–32 clave compleja), `AuthContext`, `useLoginForm`, `LoginScreen` (Hero Split `#102A63` + logo oficial sin fondo + *"Recordar mi usuario"* + autofill nativo) y guard de sesión en `app/_layout.js`.
  - [x] **Módulo 2 — Navegación por Rol (`BottomNavBar` con Hub & Spoke) y Dashboard (`Inicio` Admin y Entrenador, nombre + apellido adaptativo).**
  - [x] **Módulo 3 — Gestión · Personal y Accesos (`src/features/usuarios/`):** `usuarioService`, `usuarioValidator`, `useUsuarios`, `UsuarioFormModal` (edición completa incl. cédula y usuario, debounce 400ms contra `/disponibilidad`, prefijos VE), `PersonalScreen` (`ListCrudScreen`) y Hub `Gestión`.
  - [x] **Módulo 4 — Hub Deportivo (`frontend/` — COMPLETADO):**
    - [x] **4.1:** Hub Deportivo reorganizado por tareas (*Operación diaria* + *Organización del club* con accesos directos a Temporadas, Categorías y Equipos + vista Planteles Entrenador) y Estructura del Club en `src/features/deportivo/` y rutas `deportivo` / `estructura`.
    - [x] **4.2:** Atletas y Ficha Médica satélite (`UPSERT`) en `src/features/atletas/` y ruta `atletas` (cédula opcional `V/E/P`, edad 3–80 años con `DatePicker`, debounce 400ms y fix de teclado en `FormModal` para Android).
    - [x] **4.3:** Representantes y Vínculos Familiares N:M en `src/features/representantes/` y ruta `representantes` (debounce 400ms, `Select` buscable con `FlatList`, unicidad de madre/padre en backend y frontend, límites de cédula `V/E` 5–8 y `J/P` 5–9).
    - [x] **4.4:** Conformación de Planteles (Base/Refuerzos/Dorsales `10B`, posiciones fijas `Portero/Defensa/Mediocampista/Delantero`) y Cuerpo Técnico + Ficha Médica de Emergencia para Entrenadores en `src/features/planteles/` y ruta `planteles`.
  - [x] **Módulo 5 — Backoffice SaaS (`superadmin`, gestión global de academias — COMPLETADO).**
- [x] **Fase 4: Backend & Frontend — Módulo de Operación en Cancha (Asistencia Offline-First — COMPLETADO)**
  - [x] Backend PHP 8.5 (`RF-ASI-01` a `RF-ASI-03`): `CrearSesionAsistenciaDTO`, `GuardarRegistrosAsistenciaDTO`, `SincronizarAsistenciaDTO`, `SesionAsistenciaRepository`, `RegistroAsistenciaRepository`, `AsistenciaService`, `asistencia_controller.php`, `routes/asistencias.php`, `AsistenciaServiceTest` (PHPUnit) y colección Postman `FichApp_Asistencia.postman_collection.json`.
  - [x] Frontend Expo SDK 58: `TimePicker` reutilizable, capa SQLite (`asistenciaDb.js`), detección de red (`useConectividad.js`), `AsistenciaScreen` (`QuickActionScreen` para Entrenador con modo online/offline e historial) y `AsistenciaGlobalScreen` (seguimiento consolidado en `Gestión` para Administrador).
- [x] **Fase 5: Backend & Frontend — Módulo Financiero y Cobranzas (Multi-moneda USD/VES — COMPLETADO)**
  - [x] Backend PHP 8.5 (`RF-FIN-01` a `RF-FIN-10`): parche `patch_v_estado_obligacion.sql`, 12 DTOs, 9 Repositorios PDO, 4 Servicios (`ConfiguracionFinancieraService`, `ObligacionService`, `CobranzaService`, `GastoYResumenService`), 2 Controladores funcionales, rutas `/api/v1/finanzas/*` (solo Admin), bloqueo diario de sincronización BCV, 14 pruebas PHPUnit (`ConfiguracionFinancieraServiceTest` y `FinanzasCobranzaServiceTest`) y colección Postman `FichApp_Finanzas.postman_collection.json`.
  - [x] Frontend Expo SDK 58 (`src/features/finanzas/`): `finanzasService`, `finanzasValidator`, `useFinanzas`, `FinanzasHubScreen`, `FinanzasConfigScreen` (Tasas BCV manual/API con aviso "BCV al día", Políticas, Becas), `ObligacionesScreen` (emisión individual/lote, detalle y ajustes), `CobrosScreen` (pagos USD/VES familiares, conversor rápido USD→Bs., libro mayor saldo a favor y reversiones), `EgresosScreen` y conexión de Tasa BCV + KPIs reales en `DashboardScreen` Admin.
- [x] **Fase 6.1: Bitácora de Auditoría (`RF-SEG-05` — COMPLETADO)**
  - [x] Backend PHP 8.5: `AuditoriaRepository` (consulta paginada, filtros dinámicos y detalle), `ConsultarAuditoriaDTO`, `AuditoriaService`, `auditoria_controller.php`, `routes/auditoria.php` (`/api/v1/auditoria`, solo Admin), `AuditoriaServiceTest` (PHPUnit) y colección Postman `FichApp_Auditoria.postman_collection.json`.
  - [x] Frontend Expo SDK 58 (`src/features/auditoria/`): `auditoriaService`, `auditoriaFormatter`, `useAuditoria`, `AuditoriaDetalleModal` (detalles humanos sin JSON crudo y botón único `Cerrar`), `AuditoriaScreen` y activación en `Gestión → Bitácora de auditoría`.
- [x] **Fase 6.2: Mi Perfil editable y Preferencias (`DMR Stack` — COMPLETADO)**
  - [x] Backend PHP 8.5: `PUT /api/v1/auth/perfil` (`ActualizarPerfilDTO`) y `PUT /api/v1/auth/clave` (`CambiarClaveDTO`, revocación opcional de otras sesiones y auditoría), con `PerfilServiceTest` (PHPUnit).
  - [x] Frontend Expo SDK 58 (`src/features/perfil/`): `PerfilScreen` bajo arquetipo `DetailScreen` DMR Stack con edición de datos personales (`EditarPerfilModal`), cambio de contraseña (`CambiarClaveModal`), selector de tema **Claro / Oscuro** (`useTheme`) y cierre de sesión con `ConfirmBottomSheet`.
- [x] **Módulo Final (COMPLETADO): Backoffice SaaS (`superadmin`)**
  - [x] Backend PHP 8.5: `SuperadminMiddleware`, `AcademiaRepository`, 4 DTOs (`CrearAcademiaDTO` con `normalizarDocumentoFiscal`, `ActualizarAcademiaDTO`, `CambiarEstadoAcademiaDTO`, `RestablecerClaveAdminDTO`), `BackofficeService` (incl. validación teléfono distinto academia/admin inicial), `backoffice_controller.php`, rutas `/api/v1/backoffice/*`, `BackofficeServiceTest` (PHPUnit) y colección Postman `FichApp_Backoffice.postman_collection.json`.
  - [x] Frontend Expo SDK 58 (`src/features/backoffice/`): navegación dedicada de 4 pestañas para `superadmin` (`Inicio` con campana `Bell`, `Academias`, `Auditoría`, `Perfil`), `BackofficeDashboardScreen`, `AcademiasScreen`, `AcademiaDetalleScreen`, `AuditoriaGlobalScreen` y 4 modales (`AcademiaFormModal` con `Select` de RIF `J/V/E/G` máx. 9 dígitos + validación tiempo real de teléfono duplicado, `CambiarEstadoAcademiaModal`, `AdminAcademiaFormModal`, `RestablecerClaveModal`).
- [x] **Mejoras transversales de pulido (COMPLETADO):**
  - [x] Token `textOnHero` en `tokens.js` aplicado en `ScreenHeader`, `DashboardScreen`, `BackofficeDashboardScreen` y `LoginScreen` (contraste corregido en modo oscuro).
  - [x] Prefijo telefónico `0422` (Digitel) agregado en `usuarioValidator.js`, `perfilValidator.js`, `ActualizarPerfilDTO`, `CrearRepresentanteDTO` y `ActualizarRepresentanteDTO`.
  - [x] Skeleton loaders animados integrados en `StateView.js` (`varianteCarga`: `lista` | `dashboard` | `detalle`) sin librerías externas.
  - [x] `FormModal.js` cambiado a `animationType="fade"` (igual a `ConfirmBottomSheet`, `Select`, `DatePicker`, `TimePicker`).
  - [x] `PerfilServiceTest.php` corregido (instancia real `RateLimitService` con mock de `RateLimitRepository`, evitando error de clase `final` en PHPUnit 11).
  - [x] Coherencia `Sub-XX` ↔ `anio_base` y transición anual guiada (`TransicionCategoriasModal`, alerta en `Dashboard` y `Estructura → Categorías`, validación condicional en `CategoriaService::actualizar()`).
- [ ] **Próximo Módulo Planificado: Reportes Estadísticos (`Gestión → Reportes`)**
  - [ ] Implementación incremental una pestaña a la vez: `Finanzas` → `Asistencia` → `Deportivo`.
  - [ ] Gráficos visuales simples con `View` nativos (sin librerías pesadas inicialmente).
  - [ ] Exportación estándar en **PDF** (descargar/compartir).