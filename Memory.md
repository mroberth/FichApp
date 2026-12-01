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
   - Teléfonos en Venezuela: Manejo obligatorio de prefijos oficiales (`0412`, `0414`, `0424`, `0416`, `0426`) + 7 dígitos numéricos de abonado (11 dígitos totales).
   - Longitud de datos personales: `nombre` y `apellido` limitados estrictamente a 50 caracteres alfabéticos (`sanitizarSoloTexto`).
   - Regla universal de contador en inputs: Todos los inputs de texto y numéricos muestran obligatoriamente el conteo de caracteres y límite (`longitud/limite`), activo por defecto (`mostrarContador = true`) en `Input.js`.
   - Ergonomía táctil en Android: `BottomNavBar` flotante con `useSafeAreaInsets()`, pestaña activa ovalada (`borderRadius: 20`, `overflow: 'hidden'`), y botón flotante (+) en `bottom: 112`.
   - Confirmación y notificaciones institucionales: Cero alertas nativas del sistema (`Alert.alert`); uso exclusivo de `ConfirmBottomSheet` para acciones destructivas/cambios de estado y `Toast` flotante para retroalimentación.
   - Selectores desplegables ergonómicos: Uso del componente reutilizable `Select.js` para tipos de documento (`V`, `E`, `P`, `J`) y prefijos de telefonía móvil (`0412`, `0414`, `0424`, `0416`, `0426`) en sustitución de botones segmentados o scrolls horizontales recortados, optimizando el espacio en pantalla.
   - Estrategia anti-sobrecarga de red y caché en memoria: Caché TTL (60s) y deduplicación de promesas en vuelo en `api.js`, auto-invalidación en mutaciones, preservación de pestañas montadas en `App.js` (`display: 'none'`), y desacople de filtros en custom hooks para prevenir bloqueos por Rate Limit (HTTP 429).

6. **Arquitectura Estructural y Estandarización UI/UX (Frontend):**
   - **4 Arquetipos cerrados:** Toda pantalla nueva o refactorizada debe seguir uno de estos moldes: `HubScreen`, `ListCrudScreen`, `DetailScreen` o `QuickActionScreen`.
   - **Bloques estructurales obligatorios:** Toda pantalla se ensambla componiendo `ScreenHeader` (`hero` | `compact`), `SearchFilterBar`, `DataCard`, `MetricCard`, `Badge`, `FloatingActionButton`, `FormModal`, `ToggleCheck`, `StateView` y el catálogo centralizado `Icons.js`. Prohibido reescribir `<Modal>`, `<Svg>`, tarjetas o estados vacíos dentro de `src/screens/`.
   - **Densidad y acciones de `DataCard`:** Estructura de 3 zonas con máximo 4 datos clave y máximo **2 botones** en el pie. Toda 3ra acción secundaria (como Activar/Inactivar en Atletas) vive tocando el `Badge` de estado o dentro del `FormModal` de edición.
   - **Creación única:** Cuando una pantalla usa `FloatingActionButton` (verde lima `brandAccent` con ícono `#174D50`), quedan prohibidos los botones `+ Nuevo` duplicados en el cuerpo.
   - **Cero valores literales y contrato único en español:** Prohibido usar colores hexadecimales, `rgba(...)` o estilos de sombra fuera de `tokens.js` (extendido con `TYPOGRAPHY`, `RADIUS.xs`, `SHADOWS.sm` y variantes de estado/overlay). Todos los componentes comparten un contrato único de props en español (`titulo`, `variante`, `onCerrar`, etc.).
   - **Validación en tiempo real y reglas visibles en inputs:** Todo `Input` de formulario muestra su `regla` y valida en cada cambio (`onChangeText`), desplegando errores al instante y bloqueando el botón de guardado en `FormModal` mientras existan campos inválidos o verificaciones en curso.
   - **Reglas de inscripción de atletas (`negocio.jugador`):** Edad permitida de 3 a 80 años cumplidos y prohibición estricta de duplicar cédulas contra otros atletas (`negocio.jugador`) o contra personal de la academia (`seguridad.usuario`).
   - **Aislamiento de Dashboard por rol (`useDashboard.js`):** El rol `entrenador` nunca invoca rutas protegidas con `AdminMiddleware` (como `/api/v1/usuarios`) ni visualiza métricas financieras o de nómina; los módulos futuros (ej. Fase 5) se reservan con estado neutro (`Próximamente` / `Pendiente`) sin montos ficticios (`$0.00`).

---

## 2. Estado del Plan de Trabajo

- [x] **Fase 0: Base de Datos**
  - [x] Esquema relacional completado y desplegado en local (`databases/fichapp_schema.sql`).
  - [x] Especificación de Requisitos Funcionales (`docs/Requisitos_funcionales.md`).
  - [x] Especificación de Requisitos No Funcionales (`docs/Requisitos_no_funcionales.md`).
- [x] **Fase 1: Backend — Core & Módulo de Autenticación (MÓDULO CULMINADO)**
  - [x] `composer.json` y autoload PSR-4 configurado.
  - [x] Clases de Infraestructura `App\Core\` (`Database`, `Env`, `Respuesta`, `ExcepcionApi`, `ErrorCodes`, `DecimalMath`, `Router`, `Auth`, `ContextoTenant`).
  - [x] Pipeline de Middlewares (`CorsMiddleware`, `RateLimitMiddleware`, `AuthMiddleware`, `TenantMiddleware`).
  - [x] Repositorios de Seguridad (`UsuarioRepository`, `SesionTokenRepository`, `RateLimitRepository`, `AuditoriaRepository`).
  - [x] Servicios de Seguridad (`RateLimitService`, `AuthService`).
  - [x] DTO y Controlador de Autenticación (`LoginDTO`, `auth_controller.php`).
  - [x] Registro de rutas `/api/v1/auth/login`, `/api/v1/auth/logout` y `/api/v1/auth/perfil`.
- [x] **Fase 1.1: Frontend — Módulo de Login & Sesión Móvil (CULMINADO)**
  - [x] Inicialización del proyecto Expo SDK 58 (JavaScript puro `.js`).
  - [x] Tokens del Sistema de Diseño (`src/theme/tokens.js`) bajo regla 60-30-10.
  - [x] Capa de red / Cliente HTTP (`src/services/api.js`).
  - [x] Gestión segura de sesión con `expo-secure-store` (`src/services/storage.js`).
  - [x] Custom hook `useAuth` (`src/hooks/useAuth.js`).
  - [x] Pantalla de Login ergonómica con Hero Split (`src/screens/LoginScreen.js`).
- [x] **Fase 2: Backend & Frontend — Módulo de Personal / Usuarios (`seguridad.usuario`) (MÓDULO CULMINADO)**
  - [x] Backend: DTOs, Repositorio, Servicio y Controlador funcional para listar, crear, actualizar y desactivar usuarios del personal (entrenadores/administradores).
  - [x] Backend: Endpoint `/api/v1/usuarios/disponibilidad` para verificación asíncrona de duplicados sin crear el registro.
  - [x] Backend: Rutas protegidas con `AuthMiddleware`, `TenantMiddleware` y `AdminMiddleware`.
  - [x] Backend: Pruebas unitarias PHPUnit y colección de integración para Postman (`tests/postman/FichApp_Personal_Usuarios.postman_collection.json`) aprobadas 100%.
  - [x] Frontend: Validación reactiva en formulario de usuarios con Debounce asíncrono (400ms) para Cédula, Usuario, Correo y Teléfono.
  - [x] Frontend: Soporte para prefijos de telefonía móvil de Venezuela (`0412`, `0414`, `0424`, `0416`, `0426`) + 7 dígitos numéricos.
  - [x] Frontend: Limitación estricta de nombres y apellidos a 50 caracteres alfabéticos con contador visible (`longitud/50`).
  - [x] Frontend: Alineación horizontal precisa (eje X e Y) entre el selector de tipo de documento (`V, E, P, J`) y el input de cédula.
  - [x] Frontend: Elevación del botón flotante (+) para evitar solapamiento con la barra de navegación en teléfonos con gestos y 3 botones.
  - [x] Frontend: Sincronización en tiempo real del perfil editado en el Dashboard y almacenamiento seguro sin requerir recargar la app.
  - [x] Frontend: Botón de cierre de sesión en cabeceras superiores con hoja de confirmación `ConfirmBottomSheet`.
  - [x] Frontend: Píldora de navegación activa con esquinas redondeadas orgánicas (`borderRadius: 20`, `overflow: 'hidden'`).
- [x] **Fase 3: Backend & Frontend — Módulo de Estructura Deportiva, Atletas y Familias (`negocio`) (FASE CULMINADA)**
  - [x] **Submódulo 3.1: Estructura Base del Club (Temporadas, Categorías y Equipos) — Backend**
    - [x] DTOs inmutables con validación estricta (`CrearTemporadaDTO`, `ActualizarTemporadaDTO`, `CrearCategoriaDTO`, `ActualizarCategoriaDTO`, `CambiarEstadoCategoriaDTO`, `CrearEquipoDTO`, `ActualizarEquipoDTO`, `CambiarEstadoEquipoDTO`).
    - [x] Repositorios con consultas preparadas PDO (`TemporadaRepository`, `CategoriaRepository`, `EquipoRepository`).
    - [x] Servicios con lógica transaccional y auditoría inmutable (`TemporadaService`, `CategoriaService`, `EquipoService`). Regla de temporada única activa garantizada.
    - [x] Controladores funcionales (`temporada_controller.php`, `categoria_controller.php`, `equipo_controller.php`).
    - [x] Rutas registradas y protegidas con `AuthMiddleware`, `TenantMiddleware` y `AdminMiddleware`.
    - [x] Pruebas unitarias completas en PHPUnit (`TemporadaServiceTest`, `CategoriaServiceTest`, `EquipoServiceTest`).
    - [x] Colección de integración Postman (`tests/postman/FichApp_Estructura_Club.postman_collection.json`).
  - [x] **Submódulo 3.1: Estructura Base del Club — Frontend**
    - [x] Capa de red y servicios en JavaScript puro (`src/services/estructuraService.js`) para temporadas, categorías y equipos.
    - [x] Custom hook de estado y operaciones (`src/hooks/useEstructuraClub.js`).
    - [x] Pantalla integral con tres submódulos (`src/screens/EstructuraClubScreen.js`):
      - Hero card de temporada activa con estado 'Vigente' y regla de temporada única.
      - Listado de categorías formativas por modalidad (Campo / Sala) con conteo dinámico de equipos.
      - Gestión de planteles por categoría y género con filtro horizontal reactivo.
      - Formularios modales ergonómicos y acciones protegidas mediante `ConfirmBottomSheet` y `Toast`.
    - [x] Integración en navegación (`App.js`), barra flotante institucional (`BottomNavBar.js`) y tarjeta de acceso en `DashboardScreen.js`.
    - [x] Selector interactivo de fechas mediante modal calendario puro en React Native (`src/components/CalendarPickerModal.js`).
    - [x] Corrección y normalización de edición de registros (props `value` y `onChangeText`).
    - [x] Validación deportiva de categorías formativas: relación edad cumplida / año base ($Y_{ref} - B + 1 = Sub$), sugerencia bidireccional automática y detección/corrección de incoherencias.
    - [x] Validación de nombres en categorías y planteles: rechazo de solo números y caracteres extraños en frontend y backend DTOs (422).
  - [x] **Submódulo 3.2: Atletas y Ficha Médica (`negocio.jugador`, `negocio.ficha_medica`)**
    - [x] Backend: DTOs inmutables (`CrearJugadorDTO`, `ActualizarJugadorDTO`, `CambiarEstadoJugadorDTO`, `GuardarFichaMedicaDTO`).
    - [x] Backend: Repositorios PDO (`JugadorRepository`, `FichaMedicaRepository`) con soporte de cédula opcional infantil (RF-DEP-02) y operación UPSERT idempotente para historial clínico (RF-DEP-03).
    - [x] Backend: Servicio transaccional con auditoría inmutable (`JugadorService`), validación de unicidad de cédula por academia y borrado lógico auditable.
    - [x] Backend: Controlador funcional (`jugador_controller.php`) y rutas (`/api/v1/jugadores`, `/disponibilidad`, `/{id}/ficha-medica`).
    - [x] Backend: Pruebas unitarias PHPUnit (`JugadorServiceTest`) y colección de integración Postman (`tests/postman/FichApp_Atletas_FichaMedica.postman_collection.json`).
    - [x] Frontend: Capa de red (`src/services/jugadorService.js`) y custom hook (`src/hooks/useJugadores.js`).
    - [x] Frontend: Pantalla `AtletasScreen.js` con tokens institucionales, métricas resumen, buscador reactivo, filtros por género y estado, verificación asíncrona de cédula con debounce (400ms), selector de fecha con `CalendarPickerModal.js` y modal satélite de ficha médica (carga diferida).
    - [x] Frontend: Integración en navegación flotante (`BottomNavBar.js`), enrutador (`App.js`) y tarjeta de acceso directo en `DashboardScreen.js`.
  - [x] **Fase 3.0 (Transversal): Estandarización Arquitectónica UI/UX Frontend (Pre-Submódulo 3.3)**
    - [x] Completar `tokens.js` (`TYPOGRAPHY`, `RADIUS.xs`, `SHADOWS.sm`, colores semánticos/overlay) y congelar reglas en `SKILL.md`, `Memory.md` y `Skills.md`.
    - [x] Crear bloques estructurales base (`Icons.js`, `Badge.js`, `MetricCard.js`, `StateView.js`, `ToggleCheck.js`, `ScreenHeader.js`, `SearchFilterBar.js`, `DataCard.js`, `FloatingActionButton.js`, `FormModal.js`).
    - [x] Refactorizar progresivamente `LoginScreen.js`, `DashboardScreen.js`, `PersonalScreen.js`, `EstructuraClubScreen.js`, `AtletasScreen.js` y vista Perfil en `App.js`.
  - [x] **Submódulo 3.3: Representantes y Vínculos Familiares (`negocio.representante`, `negocio.jugador_representante`)**
    - [x] Backend: DTOs inmutables (`CrearRepresentanteDTO`, `ActualizarRepresentanteDTO`, `CambiarEstadoRepresentanteDTO`, `VincularRepresentanteDTO`, `ActualizarVinculoFamiliarDTO`), repositorios PDO, servicio transaccional con auditoría inmutable, controlador funcional, rutas (`/api/v1/representantes/...`, `/api/v1/jugadores/{id}/representantes/...`), pruebas PHPUnit (`RepresentanteServiceTest`) y colección Postman (`FichApp_Representantes_Vinculos.postman_collection.json`).
    - [x] Frontend: Refactorización previa de navegación (`AppNavigator.js` + `PerfilScreen.js`), `representanteService.js`, `useRepresentantes.js`, `RepresentantesScreen.js` (`ListCrudScreen`, reutilización familiar por cédula con debounce 400ms, gestor N:M de vínculos y contacto principal único) e integración en Dashboard para rol administrador.
  - [x] **Submódulo 3.4: Asignación de Planteles y Cuerpo Técnico (`negocio.asignacion_jugador_equipo`, `negocio.asignacion_entrenador_equipo`)**
    - [x] Backend: DTOs inmutables (`AsignarJugadorEquipoDTO`, `ActualizarAsignacionJugadorDTO`, `AsignarEntrenadorEquipoDTO`, `ActualizarAsignacionEntrenadorDTO`), repositorios PDO (`AsignacionJugadorRepository`, `AsignacionEntrenadorRepository`), servicio transaccional con auditoría inmutable (`AsignacionPlantelService`), controlador funcional (`asignacion_plantel_controller.php`), rutas (`/api/v1/equipos/{id}/jugadores`, `/cuerpo-tecnico`, `/api/v1/jugadores/{id}/equipos`, `/api/v1/mis-equipos`, `/api/v1/entrenadores/{id}/equipos`), pruebas PHPUnit (`AsignacionPlantelServiceTest`) y colección Postman (`FichApp_Planteles_CuerpoTecnico.postman_collection.json`).
    - [x] Frontend: `plantelService.js`, `usePlanteles.js`, `PlantelesScreen.js` (`ListCrudScreen` con sub-pestañas Jugadores y Cuerpo Técnico, selectores de equipo/temporada, validaciones de dorsal alfanumérico y posición), ruta `'planteles'` en `AppNavigator.js`, acceso administrativo en `DashboardScreen.js` y conexión real del Dashboard del Entrenador vía `/api/v1/mis-equipos` en `useDashboard.js` y `DashboardScreen.js`.
- [ ] **Fase 4: Backend & Frontend — Módulo de Operación en Cancha (Asistencia Offline-First)**
  - [ ] RF-ASI-01 a RF-ASI-03 (Sesiones de práctica, pase de lista y sincronización SQLite <-> PostgreSQL).
- [ ] **Fase 5: Backend & Frontend — Módulo Financiero y Cobranzas (Multi-moneda USD/VES)**
  - [ ] RF-COB-01 a RF-COB-06 (Obligaciones, Tasa BCV, Cobros compuestos, Libro mayor de saldo a favor e inmutabilidad).