# 📖 Context.md — Contexto y Arquitectura de FichApp

Documento vivo que define la naturaleza del negocio, el stack técnico y la infraestructura actual de **FichApp**.

---

## 1. Propósito del Producto
**FichApp** es una plataforma SaaS *mobile-first* diseñada para la administración integral, deportiva y contable de academias y clubes de fútbol en América Latina, validando su piloto con **Obelisco FC** (Barquisimeto, Venezuela).

Resuelve cuatro desafíos críticos:
1. **Economía bimonetaria:** Cobranzas en USD y VES con conversión histórica congelada a tasa oficial BCV.
2. **Conciliación de pagos familiares:** Un pago o transferencia aplicado a múltiples obligaciones de hermanos y gestión de excedentes vía Libro Mayor (*Ledger*).
3. **Pronto-pago opcional y fraccionado:** Beneficios por pronto pago acumulativo antes de la fecha de corte configurada por academia.
4. **Cancha Offline-First:** Registro de asistencia técnica en condiciones de nula o baja conectividad con sincronización idempotente desde SQLite.

---

## 2. Stack Tecnológico

### Backend (Fase Actual)
- **Lenguaje:** PHP 8.5 Puro (Composer con PSR-4 y PSR-12).
- **Base de Datos:** PostgreSQL 16+ (Esquemas separados: `seguridad` y `negocio`).
- **Arquitectura:** Híbrida (`DIRPOLES-4`):
  `Router` $\rightarrow$ `Middlewares` $\rightarrow$ `Controller (Funciones procedimentales)` $\rightarrow$ `DTO (Readonly Class)` $\rightarrow$ `Service` $\rightarrow$ `Repository (PDO)`
- **Aritmética:** Extensión `bcmath` para precisión decimal fija.
- **Autenticación:** Tokens Bearer criptográficos con hash SHA-256 almacenados en `seguridad.sesion_token`.

### Frontend Móvil (Fase Actual / Activo)
- **Entorno:** React Native 0.88 + React 19.3 + Expo SDK 58 + Expo Router.
- **Arquitectura:** Feature-Based (`app/` + `src/shared/` + `src/features/<modulo>/`) con TanStack Query (`@tanstack/react-query`) para caché/estado de servidor y React Context para Auth y Tema.
- **Lenguaje:** JavaScript Puro (`.js`), sin TypeScript.
- **Persistencia Local:** Expo Secure Store (credenciales) y Expo SQLite (asistencia Offline-First en Fase 4).

---

## 3. Contrato de Respuesta de la API REST

Toda respuesta HTTP debe apegarse estrictamente a este esquema JSON:

### Éxito (HTTP 200, 201)
```json
{
  "exito": true,
  "datos": { ... }
}
```

### Error (HTTP 400, 401, 403, 404, 409, 422, 429, 500)
```json
{
  "exito": false,
  "error": {
    "codigo": "NOMBRE_ERROR_ESTANDARIZADO",
    "mensaje": "Mensaje en español comprensible para el usuario final."
  }
}
```

---

## 4. Árbol de Carpetas Vivo del Backend (Fases 1, 2 y 3.1: Core, Seguridad y Estructura Base)

El backend inicia exclusivamente con la infraestructura base y el módulo de seguridad:

```text
backend/
├── composer.json                              # Configuración PSR-4 (App\ -> app/)
├── .env.example                               # Variables de entorno
├── public/
│   └── index.php                              # Front Controller: punto de entrada HTTP único
├── database/
│   └── seed_admin.php                         # Seeder para usuario administrador inicial
├── app/
│   ├── bootstrap.php                          # Inicializador de entorno, helpers (env, load_controller)
│   ├── Config/
│   │   └── database.php                       # Parámetros de conexión PostgreSQL
│   ├── Core/                                  # Infraestructura base reutilizable
│   │   ├── Database.php                       # Conexión Singleton PDO y transacciones
│   │   ├── Router.php                         # Enrutador HTTP ligero
│   │   ├── Respuesta.php                      # Formateador JSON (exito / error)
│   │   ├── ExcepcionApi.php                   # Excepción tipada con código HTTP
│   │   ├── ErrorCodes.php                     # Catálogo de códigos de error
│   │   ├── DecimalMath.php                    # Operaciones seguras con bcmath
│   │   ├── Env.php                            # Lector de variables de entorno
│   │   ├── Auth.php                           # Contexto en memoria del usuario autenticado
│   │   └── ContextoTenant.php                 # Contenedor del id_academia activo
│   ├── Middlewares/                           # Filtros globales y de ruta
│   │   ├── CorsMiddleware.php                 # Encabezados CORS y manejo de OPTIONS
│   │   ├── AuthMiddleware.php                 # Validación de Bearer token y estado activo
│   │   ├── RateLimitMiddleware.php            # Control global por verbo (GET / WRITE)
│   │   ├── TenantMiddleware.php               # Control estricto de id_academia
│   │   └── AdminMiddleware.php                # Autorización por rol (administrador / superadmin)
│   ├── DTOs/
│   │   ├── LoginDTO.php                       # Sanitización de nombre_usuario y clave
│   │   ├── CrearUsuarioDTO.php                # Validación para creación de personal
│   │   ├── ActualizarUsuarioDTO.php           # Validación para actualización de personal
│   │   ├── CambiarEstadoUsuarioDTO.php        # Validación para activar/desactivar usuario
│   │   ├── CrearTemporadaDTO.php              # Validación para ciclos deportivos
│   │   ├── ActualizarTemporadaDTO.php         # Validación para actualización de temporada
│   │   ├── CrearCategoriaDTO.php              # Validación para divisiones formativas
│   │   ├── ActualizarCategoriaDTO.php         # Validación para actualización de categoría
│   │   ├── CambiarEstadoCategoriaDTO.php      # Validación para activación/inactivación de categoría
│   │   ├── CrearEquipoDTO.php                 # Validación para creación de planteles
│   │   ├── ActualizarEquipoDTO.php            # Validación para actualización de equipo
│   │   ├── CambiarEstadoEquipoDTO.php         # Validación para activación/inactivación de equipo
│   │   ├── CrearJugadorDTO.php                # Validación para inscripción de atletas (cédula opcional)
│   │   ├── ActualizarJugadorDTO.php           # Validación para actualización de atletas
│   │   ├── CambiarEstadoJugadorDTO.php        # Validación para cambio de estado de atletas
│   │   ├── GuardarFichaMedicaDTO.php          # Validación para historial clínico y emergencias
│   │   ├── AsignarJugadorEquipoDTO.php        # Validación para asignación base/refuerzo y dorsal
│   │   ├── ActualizarAsignacionJugadorDTO.php # Validación para edición de asignación en plantel
│   │   ├── AsignarEntrenadorEquipoDTO.php     # Validación para asignación de cuerpo técnico
│   │   └── ActualizarAsignacionEntrenadorDTO.php # Validación para cambio de rol técnico
│   ├── Controllers/
│   │   ├── auth_controller.php                # Funciones despachadoras: login, logout, perfil
│   │   ├── usuario_controller.php             # Funciones despachadoras: listar, obtener, crear, actualizar, cambiarEstado
│   │   ├── temporada_controller.php           # Funciones despachadoras: listar, obtener, crear, actualizar, activar
│   │   ├── categoria_controller.php           # Funciones despachadoras: listar, obtener, crear, actualizar, cambiarEstado
│   │   ├── equipo_controller.php              # Funciones despachadoras: listar, obtener, crear, actualizar, cambiarEstado
│   │   ├── jugador_controller.php             # Funciones despachadoras: listar, obtener, crear, actualizar, cambiarEstado, eliminar, ficha médica
│   │   └── asignacion_plantel_controller.php  # Funciones despachadoras: planteles, cuerpo técnico y mis-equipos
│   ├── Services/
│   │   ├── RateLimitService.php               # Algoritmo de bloqueo temporal en seguridad.rate_limit
│   │   ├── AuthService.php                    # Login, verificación bcrypt y emisión de sesion_token
│   │   ├── UsuarioService.php                 # Gestión de personal, validaciones de tenant y auditoría
│   │   ├── TemporadaService.php               # Ciclos deportivos, regla de temporada única activa y auditoría
│   │   ├── CategoriaService.php               # Categorías formativas, validación de modalidad y auditoría
│   │   ├── EquipoService.php                  # Planteles deportivos por categoría y auditoría
│   │   ├── JugadorService.php                 # Inscripción, cédula opcional, ficha médica satélite y auditoría
│   │   └── AsignacionPlantelService.php       # Conformación de planteles, regla base única, cuerpo técnico y auditoría
│   ├── Repositories/
│   │   ├── RateLimitRepository.php            # Operaciones sobre seguridad.rate_limit
│   │   ├── UsuarioRepository.php              # Operaciones sobre seguridad.usuario y seguridad.rol
│   │   ├── SesionTokenRepository.php          # Operaciones sobre seguridad.sesion_token
│   │   ├── AuditoriaRepository.php            # Registro inmutable en seguridad.registro_auditoria
│   │   ├── TemporadaRepository.php            # Operaciones sobre negocio.temporada
│   │   ├── CategoriaRepository.php            # Operaciones sobre negocio.categoria
│   │   ├── EquipoRepository.php               # Operaciones sobre negocio.equipo
│   │   ├── JugadorRepository.php              # Operaciones sobre negocio.jugador
│   │   ├── FichaMedicaRepository.php          # Operaciones sobre negocio.ficha_medica (UPSERT)
│   │   ├── AsignacionJugadorRepository.php    # Operaciones sobre negocio.asignacion_jugador_equipo
│   │   └── AsignacionEntrenadorRepository.php # Operaciones sobre negocio.asignacion_entrenador_equipo
│   └── routes/
│       ├── auth.php                           # Endpoints de autenticación (/api/v1/auth/...)
│       ├── usuarios.php                       # Endpoints de personal (/api/v1/usuarios/...)
│       ├── temporadas.php                     # Endpoints de temporadas (/api/v1/temporadas/...)
│       ├── categorias.php                     # Endpoints de categorías (/api/v1/categorias/...)
│       ├── equipos.php                        # Endpoints de equipos (/api/v1/equipos/...)
│       ├── jugadores.php                      # Endpoints de atletas y ficha médica (/api/v1/jugadores/...)
│       └── planteles.php                      # Endpoints de planteles, cuerpo técnico y mis-equipos
└── tests/
    ├── Unit/                                  # Pruebas unitarias PHPUnit
    └── postman/                               # Colecciones Postman de integración
```

---

## 5. Árbol de Carpetas Vivo del Frontend (Expo SDK 58 · Feature-Based + Expo Router)

```text
frontend/
├── package.json
├── app.json
├── .env.example
├── assets/
│   ├── fichapp-sin-fondo.png                  # Logo oficial para fondos claros
│   └── fichapp-logo-oscuro.png                # Variante de logo para hero oscuro (opcional)
├── .antigravity/
│   └── SKILLS/
│       └── dmr-stack-design/                  # Sistema de diseño global DMR Stack
├── app/                                       # Enrutamiento por archivos (Expo Router)
│   ├── _layout.js                             # Fuentes, Providers (Query, Theme, Auth) y guard de sesión
│   ├── index.js                               # Redirección inicial según estado de sesión
│   ├── (auth)/
│   │   └── login.js                           # Ruta pública de inicio de sesión
│   └── (app)/                                 # Rutas privadas con Tabs adaptadas por rol
│       ├── _layout.js                         # Tabs + BottomNavBar (5 tabs Admin / 4 tabs Entrenador)
│       ├── index.js                           # Pestaña Inicio (DashboardScreen Admin / Entrenador)
│       ├── deportivo.js                       # Pestaña Deportivo (Hub Admin) / Planteles (Entrenador)
│       ├── estructura.js                      # Sub-pantalla Estructura del Club (padre: deportivo)
│       ├── atletas.js                         # Sub-pantalla Atletas y Ficha Médica (padre: deportivo)
│       ├── finanzas.js                        # Pestaña Finanzas (solo Admin, stub Fase 5)
│       ├── gestion.js                         # Pestaña Gestión (Hub de módulos administrativos)
│       ├── personal.js                        # Sub-pantalla Personal y Accesos (padre: gestion)
│       ├── asistencia.js                      # Pestaña Asistencia (solo Entrenador, stub Fase 4)
│       └── perfil.js                          # Pestaña Mi Perfil (resumen de sesión y logout)
└── src/
    ├── shared/                                # Infraestructura y bloques UI transversales
    │   ├── theme/
    │   │   ├── tokens.js                      # Paleta Azul Estadio + DMR Stack, tipografía, radios, sombras
    │   │   └── ThemeContext.js                # Provider y hook useTheme()
    │   ├── api/
    │   │   ├── httpClient.js                  # Cliente fetch con Bearer, contrato JSON y manejo de 401
    │   │   └── queryClient.js                 # Configuración global de TanStack Query
    │   ├── storage/
    │   │   └── sessionStorage.js              # Persistencia segura con expo-secure-store
    │   └── components/
    │       ├── BrandLogo.js                   # Logo oficial FichApp (directo / oscuro / emblema)
    │       ├── Input.js                       # Input ergonómico con contador, regla y validación reactiva
    │       ├── Button.js                      # Botón institucional por variantes
    │       ├── Toast.js                       # Notificación flotante institucional
    │       ├── Badge.js                       # Etiqueta semántica de estado (>= 11px)
    │       ├── MetricCard.js                  # Tarjeta uniforme de KPI con tabular-nums
    │       ├── ScreenHeader.js                # Cabecera institucional (hero | compact)
    │       ├── StateView.js                   # Vista unificada de loading, empty y error
    │       ├── ConfirmBottomSheet.js          # Hoja inferior de confirmación (cero Alert.alert)
    │       ├── BottomNavBar.js                # Barra inferior flotante adaptada por rol (Hub & Spoke)
    │       ├── Select.js                      # Selector desplegable modal ergonómico
    │       ├── SearchFilterBar.js             # Banda fija de búsqueda y filtros
    │       ├── DataCard.js                    # Tarjeta estándar de 3 zonas y máx. 2 acciones
    │       ├── FloatingActionButton.js        # Botón flotante único (+) en #26D3B4
    │       ├── FormModal.js                   # Bottom Sheet estándar de creación y edición
    │       ├── DatePicker.js                  # Calendario modal reutilizable (días, mes/año, rangos)
    │       └── ToggleCheck.js                 # Casilla booleana reutilizable para formularios
    └── features/                              # Módulos de negocio aislados
        ├── auth/
        │   ├── services/authService.js        # /api/v1/auth/login, /logout, /perfil
        │   ├── validators/loginValidator.js   # Reglas de usuario y clave compleja
        │   ├── context/AuthContext.js         # Estado global de sesión e hidratación
        │   ├── hooks/useLoginForm.js          # Mutación TanStack Query y manejo de lockout
        │   └── screens/LoginScreen.js         # Pantalla Login con Hero Split Azul Estadio
        ├── dashboard/
        │   ├── services/dashboardService.js   # Lectura por rol (Admin vs Entrenador sin rutas prohibidas)
        │   ├── hooks/useDashboard.js          # Queries en paralelo con TanStack Query + pull-to-refresh
        │   └── screens/DashboardScreen.js     # HubScreen Admin y Entrenador (KPIs, alertas, atajos)
        ├── usuarios/
        │   ├── services/usuarioService.js     # /api/v1/usuarios y /disponibilidad
        │   ├── validators/usuarioValidator.js # Sanitización, prefijos VE, cédula y clave compleja
        │   ├── hooks/useUsuarios.js           # Query, filtros locales, mutaciones e invalidación
        │   ├── components/UsuarioFormModal.js # Formulario 1 columna con debounce 400ms
        │   └── screens/PersonalScreen.js      # ListCrudScreen de personal (Admin / Entrenador)
        ├── deportivo/
        │   ├── services/estructuraService.js  # /api/v1/temporadas, /categorias, /equipos y /mis-equipos
        │   ├── validators/estructuraValidator.js # Sanitización, fechas ISO y reglas de estructura
        │   ├── hooks/useDeportivoHub.js       # Lectura aislada por rol (Admin vs Entrenador)
        │   ├── hooks/useEstructuraClub.js     # Queries, filtros locales y mutaciones con auto-invalidación
        │   ├── components/TemporadaFormModal.js # FormModal de temporadas FVF (Apertura/Clausura + DatePicker)
        │   ├── components/CategoriaFormModal.js # FormModal de categorías (Fútbol campo / sala)
        │   ├── components/EquipoFormModal.js  # FormModal de equipos con selector de categoría activa
        │   ├── screens/DeportivoHubScreen.js  # HubScreen Admin y vista Planteles Entrenador
        │   └── screens/EstructuraClubScreen.js # ListCrudScreen con sub-tabs Temporadas / Categorías / Equipos
        └── atletas/
            ├── services/atletaService.js      # /api/v1/jugadores, /disponibilidad y /ficha-medica
            ├── validators/atletaValidator.js  # Edad 3–80, cédula opcional V/E/P y ficha médica VE
            ├── hooks/useAtletas.js            # Queries, filtros locales, mutaciones y useFichaMedica
            ├── components/AtletaFormModal.js  # FormModal con DatePicker, ToggleCheck cédula y debounce 400ms
            ├── components/FichaMedicaModal.js # FormModal UPSERT ficha médica y certificado
            └── screens/AtletasScreen.js       # ListCrudScreen de atletas y acceso rápido a ficha médica
```