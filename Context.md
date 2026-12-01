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
- **Entorno:** React Native 0.88 + React 19 + Expo SDK 58.
- **Lenguaje:** JavaScript Puro (`.js`), sin TypeScript.
- **Persistencia Local:** Expo SQLite (asistencia) y Expo Secure Store (credenciales).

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

## 5. Árbol de Carpetas Vivo del Frontend (React Native + Expo SDK 58)

```text
frontend/
├── package.json
├── App.js                                     # Enrutamiento condicional y orquestación de sesión
├── .antigravity/
│   └── SKILLS/
│       └── fichapp-design-system/
│           └── SKILL.md                       # Especificación del Design System
└── src/
    ├── navigation/
    │   └── AppNavigator.js                    # Orquestador de rutas, pestañas montadas y sesión
    ├── theme/
    │   └── tokens.js                          # Tokens de diseño (COLORS, SPACING, RADIUS, SHADOWS)
    ├── services/
    │   ├── storage.js                         # Persistencia segura con expo-secure-store
    │   ├── api.js                             # Cliente HTTP con contrato JSON FichApp
    │   ├── authService.js                     # Endpoints de autenticación (/login, /logout, /perfil)
    │   ├── usuarioService.js                  # Endpoints de personal y usuarios (/api/v1/usuarios)
    │   ├── estructuraService.js               # Endpoints de temporadas, categorías y equipos
    │   ├── jugadorService.js                  # Endpoints de atletas y ficha médica (/api/v1/jugadores)
    │   ├── representanteService.js            # Endpoints de representantes y vínculos N:M
    │   └── plantelService.js                  # Endpoints de planteles, cuerpo técnico y mis-equipos
    ├── hooks/
    │   ├── useAuth.js                         # Custom hook de sesión
    │   ├── useDashboard.js                    # Custom hook de métricas y resumen por rol (caché 60s)
    │   ├── useUsuarios.js                     # Custom hook para gestión de personal
    │   ├── useEstructuraClub.js               # Custom hook para estructura del club (temporadas, categorías, equipos)
    │   ├── useJugadores.js                    # Custom hook para atletas, filtros, validación y ficha médica
    │   ├── useRepresentantes.js               # Custom hook para representantes, disponibilidad y vínculos familiares
    │   └── usePlanteles.js                    # Custom hook para conformación de planteles y cuerpo técnico
    ├── utils/
    │   └── validators.js                      # Sanitización y validaciones reactivas
    ├── components/
    │   ├── Icons.js                           # Catálogo único de íconos SVG parametrizados
    │   ├── Input.js                           # Input ergonómico accesible
    │   ├── Button.js                          # Botón institucional (#174D50)
    │   ├── BrandLogo.js                       # Renderizador vectorial de fichapp-2.svg
    │   ├── Toast.js                           # Notificación flotante animada con Design System
    │   ├── ConfirmBottomSheet.js              # Hoja inferior de confirmación ergonómica
    │   ├── CalendarPickerModal.js             # Selector de calendario mensual interactivo nativo
    │   ├── Select.js                          # Selector desplegable modal ergonómico (dropdown select)
    │   ├── BottomNavBar.js                    # Barra de navegación inferior fija adaptada por rol
    │   ├── Badge.js                           # Etiqueta semántica de estado (con toque opcional)
    │   ├── MetricCard.js                      # Tarjeta uniforme de KPI / métricas
    │   ├── StateView.js                       # Vista unificada de carga, vacío y error
    │   ├── ToggleCheck.js                     # Casilla booleana estándar para formularios
    │   ├── ScreenHeader.js                    # Cabecera institucional (hero | compact)
    │   ├── SearchFilterBar.js                 # Banda fija de búsqueda y filtros
    │   ├── DataCard.js                        # Tarjeta estándar de 3 zonas y máx. 2 acciones
    │   ├── FloatingActionButton.js            # Botón flotante único (+) en Verde Lima
    │   └── FormModal.js                       # Bottom Sheet único de creación y edición
    └── screens/
        ├── LoginScreen.js                     # Pantalla de Login con Hero Branding Split
        ├── DashboardScreen.js                 # Panel de inicio diferenciado (Admin vs Entrenador)
        ├── PersonalScreen.js                  # Pantalla de gestión de personal y accesos
        ├── EstructuraClubScreen.js            # Gestión integral de temporadas, categorías y equipos del club
        ├── AtletasScreen.js                   # Gestión de atletas, cédula opcional y ficha médica satélite (UPSERT)
        ├── RepresentantesScreen.js            # Gestión de representantes, reutilización familiar y vínculos N:M
        ├── PlantelesScreen.js                 # Conformación de planteles (base/refuerzos/dorsales) y cuerpo técnico
        └── PerfilScreen.js                    # Vista de perfil del usuario autenticado y cierre de sesión
```