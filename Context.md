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
- **Persistencia Local y Exportación:** Expo Secure Store (credenciales), Expo SQLite (asistencia Offline-First en Fase 4) y Expo Print / Sharing (exportación de reportes en PDF con fallback nativo).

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

## 4. Árbol de Carpetas Vivo del Backend (Fases 1–6, Backoffice SaaS y Reportes Estadísticos)

El backend inicia exclusivamente con la infraestructura base y el módulo de seguridad:

```text
backend/
├── composer.json                              # Configuración PSR-4 (App\ -> app/)
├── .env.example                               # Variables de entorno
├── public/
│   └── index.php                              # Front Controller: punto de entrada HTTP único
├── database/
│   ├── seed_admin.php                         # Seeder para usuario administrador inicial
│   └── patch_v_estado_obligacion.sql          # Corrección de vista contable (sin producto cartesiano, reversiones y saldo a favor)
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
│   │   ├── AdminMiddleware.php                # Autorización por rol (administrador / superadmin)
│   │   └── SuperadminMiddleware.php           # Autorización exclusiva para rol global superadmin
│   ├── DTOs/
│   │   ├── LoginDTO.php                       # Sanitización de nombre_usuario y clave
│   │   ├── ActualizarPerfilDTO.php            # Validación de datos personales propios (nombre, apellido, correo, teléfono VE)
│   │   ├── CambiarClaveDTO.php                # Validación de cambio de contraseña propia y revocación de otras sesiones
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
│   │   ├── CrearRepresentanteDTO.php          # Validación para creación de representantes
│   │   ├── ActualizarRepresentanteDTO.php     # Validación para edición de representantes
│   │   ├── CambiarEstadoRepresentanteDTO.php  # Validación para cambio de estado de representantes
│   │   ├── VincularRepresentanteDTO.php       # Validación para vínculo familiar N:M
│   │   ├── ActualizarVinculoFamiliarDTO.php   # Validación para actualización de parentesco/principal
│   │   ├── AsignarJugadorEquipoDTO.php        # Validación para asignación base/refuerzo, dorsal y posición fija
│   │   ├── ActualizarAsignacionJugadorDTO.php # Validación para edición de asignación en plantel
│   │   ├── AsignarEntrenadorEquipoDTO.php     # Validación para asignación de cuerpo técnico
│   │   ├── ActualizarAsignacionEntrenadorDTO.php # Validación para cambio de rol técnico
│   │   ├── CrearSesionAsistenciaDTO.php       # Validación para apertura de sesiones de práctica
│   │   ├── GuardarRegistrosAsistenciaDTO.php  # Validación para pase de lista individual
│   │   ├── SincronizarAsistenciaDTO.php       # Validación para lote offline-first con UUIDs cliente
│   │   ├── CrearTasaCambioDTO.php             # Validación de tasa USD/VES con hasta 8 decimales
│   │   ├── GuardarPoliticaCobranzaDTO.php     # Validación de tarifa mensual y pronto-pago
│   │   ├── CrearExcepcionCobroDTO.php         # Validación de becas y exoneraciones
│   │   ├── CrearObligacionDTO.php             # Validación de obligaciones individuales
│   │   ├── GenerarMensualidadesLoteDTO.php    # Validación de emisión mensual en lote idempotente
│   │   ├── CrearAjusteObligacionDTO.php       # Validación de descuentos/ajustes manuales
│   │   ├── RegistrarPagoDTO.php               # Validación de ingresos USD/VES e imputaciones familiares
│   │   ├── RevertirPagoDTO.php                # Validación de motivo para reversión no destructiva
│   │   ├── AplicarSaldoFavorDTO.php           # Validación de consumo de saldo a favor
│   │   ├── RevertirConsumoSaldoFavorDTO.php   # Validación de reversión de consumo de saldo a favor
│   │   ├── CrearGastoDTO.php                  # Validación de egresos operativos bimonetarios
│   │   ├── AnularGastoDTO.php                 # Validación de anulación auditable de gastos
│   │   ├── ConsultarAuditoriaDTO.php          # Validación de filtros de bitácora de auditoría (RF-SEG-05)
│   │   ├── ConsultarReporteAsistenciaDTO.php  # Validación de filtros del reporte estadístico de asistencia
│   │   ├── ConsultarReporteDeportivoDTO.php   # Validación de filtros del reporte estadístico deportivo
│   │   ├── CrearAcademiaDTO.php               # Validación de alta de academia + administrador inicial opcional
│   │   ├── ActualizarAcademiaDTO.php          # Validación de edición de academia (RIF, zona horaria, contacto)
│   │   ├── CambiarEstadoAcademiaDTO.php       # Validación de estado de academia (activo/suspendido/inactivo)
│   │   └── RestablecerClaveAdminDTO.php       # Validación de reset de clave de administrador desde Backoffice
│   ├── Controllers/
│   │   ├── auth_controller.php                # Funciones despachadoras: login, logout, perfil, actualizarPerfil, cambiarClave, listarSesiones, revocarSesion
│   │   ├── usuario_controller.php             # Funciones despachadoras: listar, obtener, crear, actualizar, cambiarEstado, restablecerClave
│   │   ├── temporada_controller.php           # Funciones despachadoras: listar, obtener, crear, actualizar, activar
│   │   ├── categoria_controller.php           # Funciones despachadoras: listar, obtener, crear, actualizar, cambiarEstado
│   │   ├── equipo_controller.php              # Funciones despachadoras: listar, obtener, crear, actualizar, cambiarEstado
│   │   ├── jugador_controller.php             # Funciones despachadoras: listar, obtener, crear, actualizar, cambiarEstado, eliminar, ficha médica
│   │   ├── representante_controller.php       # Funciones despachadoras: representantes, disponibilidad y vínculos familiares N:M
│   │   ├── asignacion_plantel_controller.php  # Funciones despachadoras: planteles, cuerpo técnico y mis-equipos
│   │   ├── asistencia_controller.php          # Funciones despachadoras: sesiones, registros y sincronización offline
│   │   ├── finanzas_config_controller.php     # Funciones despachadoras: tasas BCV (manual/API), políticas y becas
│   │   ├── finanzas_operacion_controller.php  # Funciones despachadoras: obligaciones, pagos, reversiones, saldo a favor, gastos y resumen KPIs
│   │   ├── auditoria_controller.php           # Funciones despachadoras: consulta, filtros y detalle de bitácora de auditoría
│   │   ├── reportes_controller.php            # Funciones despachadoras: reportes estadísticos (finanzas, asistencia, deportivo)
│   │   ├── notificacion_controller.php        # Función despachadora: centro de notificaciones consolidado por rol
│   │   └── backoffice_controller.php          # Funciones despachadoras: resumen SaaS, notificaciones, academias, admins y auditoría global
│   ├── Services/
│   │   ├── RateLimitService.php               # Algoritmo de bloqueo temporal en seguridad.rate_limit
│   │   ├── AuthService.php                    # Login, verificación bcrypt y emisión de sesion_token
│   │   ├── UsuarioService.php                 # Gestión de personal, validaciones de tenant y auditoría
│   │   ├── TemporadaService.php               # Ciclos deportivos, regla de temporada única activa y auditoría
│   │   ├── CategoriaService.php               # Categorías formativas, validación de modalidad y auditoría
│   │   ├── EquipoService.php                  # Planteles deportivos por categoría y auditoría
│   │   ├── JugadorService.php                 # Inscripción, cédula opcional, ficha médica satélite y auditoría
│   │   ├── RepresentanteService.php           # Representantes, unicidad cruzada, vínculos N:M y madre/padre únicos
│   │   ├── AsignacionPlantelService.php       # Conformación de planteles, elegibilidad por año base, cuerpo técnico y auditoría
│   │   ├── AsistenciaService.php              # Sesiones de práctica, pase de lista y sincronización idempotente en lote
│   │   ├── ConfiguracionFinancieraService.php # RF-FIN-01 a RF-FIN-03 (Tasas BCV manual/API, Políticas y Becas)
│   │   ├── ObligacionService.php              # RF-FIN-04, emisión masiva idempotente, ajustes y máquina de estados/pronto-pago
│   │   ├── CobranzaService.php                # RF-FIN-05 a RF-FIN-09 (Pagos bimonetarios, imputaciones, ledger y reversiones)
│   │   ├── GastoYResumenService.php           # RF-FIN-10 (Egresos operativos) y resumen financiero ejecutivo KPIs
│   │   ├── AuditoriaService.php               # RF-SEG-05 (Consulta inmutable, filtros dinámicos y detalle)
│   │   ├── ReporteFinancieroService.php       # Reporte estadístico financiero (ratios DecimalMath, serie 6 meses y morosidad)
│   │   ├── ReporteAsistenciaService.php       # Reporte estadístico de asistencia (equipo, entrenador, atleta, tendencia y alertas)
│   │   ├── ReporteDeportivoService.php        # Reporte estadístico deportivo (categoría, modalidad, planteles y ficha médica)
│   │   ├── NotificacionService.php            # Centro de notificaciones reales por rol (Admin, Entrenador aislado, Superadmin)
│   │   └── BackofficeService.php              # Backoffice SaaS: gestión global de academias, admins, reset clave y auditoría global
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
│   │   ├── RepresentanteRepository.php        # Operaciones sobre negocio.representante
│   │   ├── JugadorRepresentanteRepository.php # Operaciones sobre negocio.jugador_representante (N:M)
│   │   ├── AsignacionJugadorRepository.php    # Operaciones sobre negocio.asignacion_jugador_equipo
│   │   ├── AsignacionEntrenadorRepository.php # Operaciones sobre negocio.asignacion_entrenador_equipo
│   │   ├── SesionAsistenciaRepository.php     # Operaciones sobre negocio.sesion_asistencia y resumen
│   │   ├── RegistroAsistenciaRepository.php   # Operaciones UPSERT sobre negocio.registro_asistencia
│   │   ├── TasaCambioRepository.php           # Operaciones sobre negocio.tasa_cambio (incl. control diario BCV_API)
│   │   ├── PoliticaCobranzaRepository.php     # Operaciones sobre negocio.politica_cobranza
│   │   ├── ExcepcionCobroRepository.php       # Operaciones sobre negocio.excepcion_cobro_jugador
│   │   ├── ObligacionRepository.php           # Operaciones sobre negocio.obligacion y vista negocio.v_estado_obligacion
│   │   ├── AjusteObligacionRepository.php     # Operaciones sobre negocio.ajuste_obligacion
│   │   ├── PagoRepository.php                 # Operaciones sobre negocio.pago
│   │   ├── ImputacionPagoRepository.php       # Operaciones sobre negocio.imputacion_pago
│   │   ├── MovimientoSaldoFavorRepository.php # Operaciones sobre negocio.movimiento_saldo_favor (Libro Mayor)
│   │   ├── GastoRepository.php                # Operaciones sobre negocio.gasto
│   │   ├── ReporteFinancieroRepository.php    # Consultas analíticas financieras (evolución, cartera y morosidad)
│   │   ├── ReporteAsistenciaRepository.php    # Consultas analíticas de asistencia (equipo, entrenador, atleta y tendencia)
│   │   ├── ReporteDeportivoRepository.php     # Consultas analíticas deportivas (planteles base/refuerzos y ficha médica)
│   │   ├── NotificacionRepository.php         # Consultas ligeras aisladas para entrenador (sesiones recientes y estado médico)
│   │   └── AcademiaRepository.php             # Operaciones globales sobre seguridad.academia y métricas SaaS
│   └── routes/
│       ├── auth.php                           # Endpoints de autenticación y sesiones activas (/api/v1/auth/...)
│       ├── usuarios.php                       # Endpoints de personal (/api/v1/usuarios/...)
│       ├── temporadas.php                     # Endpoints de temporadas (/api/v1/temporadas/...)
│       ├── categorias.php                     # Endpoints de categorías (/api/v1/categorias/...)
│       ├── equipos.php                        # Endpoints de equipos (/api/v1/equipos/...)
│       ├── jugadores.php                      # Endpoints de atletas y ficha médica (/api/v1/jugadores/...)
│       ├── representantes.php                 # Endpoints de representantes y vínculos familiares N:M
│       ├── planteles.php                      # Endpoints de planteles, cuerpo técnico y mis-equipos
│       ├── asistencias.php                    # Endpoints de asistencia y sincronización (/api/v1/asistencias/...)
│       ├── finanzas.php                       # Endpoints financieros (/api/v1/finanzas/..., exclusivos Admin)
│       ├── auditoria.php                      # Endpoints de consulta de bitácora (/api/v1/auditoria/..., exclusivos Admin)
│       ├── reportes.php                       # Endpoints de reportes estadísticos (/api/v1/reportes/..., exclusivos Admin)
│       ├── notificaciones.php                 # Endpoint consolidado de notificaciones (/api/v1/notificaciones, por rol)
│       └── backoffice.php                     # Endpoints de Backoffice SaaS (/api/v1/backoffice/..., incl. /notificaciones, Superadmin)
└── tests/
    ├── Unit/                                  # Pruebas unitarias PHPUnit (incl. NotificacionServiceTest, Reportes)
    └── postman/                               # Colecciones Postman de integración (incl. FichApp_Notificaciones.postman_collection.json)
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
│       ├── _layout.js                         # Tabs + BottomNavBar (5 tabs Admin / 4 tabs Entrenador / 4 tabs Superadmin)
│       ├── index.js                           # Pestaña Inicio (DashboardScreen Admin/Entrenador o BackofficeDashboardScreen Superadmin)
│       ├── deportivo.js                       # Pestaña Deportivo (Hub Admin) / Planteles (Entrenador)
│       ├── estructura.js                      # Sub-pantalla Estructura del Club (padre: deportivo)
│       ├── atletas.js                         # Sub-pantalla Atletas y Ficha Médica (padre: deportivo)
│       ├── representantes.js                  # Sub-pantalla Representantes y Familias (padre: deportivo)
│       ├── planteles.js                       # Sub-pantalla Planteles y Cuerpo Técnico (padre: deportivo)
│       ├── finanzas.js                        # Pestaña Finanzas (HubScreen Admin)
│       ├── finanzas-config.js                 # Sub-pantalla Tasas BCV, Políticas y Becas (padre: finanzas)
│       ├── obligaciones.js                    # Sub-pantalla Obligaciones y emisión masiva (padre: finanzas)
│       ├── cobros.js                          # Sub-pantalla Pagos bimonetarios y Saldo a Favor (padre: finanzas)
│       ├── egresos.js                         # Sub-pantalla Egresos operativos (padre: finanzas)
│       ├── gestion.js                         # Pestaña Gestión (Hub de módulos administrativos)
│       ├── personal.js                        # Sub-pantalla Personal y Accesos (padre: gestion)
│       ├── asistencia-global.js               # Sub-pantalla Asistencia Global Admin (padre: gestion)
│       ├── auditoria.js                       # Sub-pantalla Bitácora de Auditoría (padre: gestion)
│       ├── reportes.js                        # Sub-pantalla Reportes Estadísticos (padre: gestion)
│       ├── asistencia.js                      # Pestaña Asistencia Offline-First (Entrenador)
│       ├── academias.js                       # Pestaña Academias (Backoffice SaaS Superadmin)
│       ├── academia-detalle.js                # Sub-pantalla Ficha de Academia y Administradores (padre: academias)
│       ├── auditoria-global.js                # Pestaña Auditoría Global Cross-Tenant (Superadmin)
│       └── perfil.js                          # Pestaña Mi Perfil (resumen de sesión y logout)
└── src/
    ├── shared/                                # Infraestructura y bloques UI transversales
    │   ├── theme/
    │   │   ├── tokens.js                      # Paleta Azul Estadio + DMR Stack (incl. textOnHero), tipografía, radios, sombras
    │   │   └── ThemeContext.js                # Provider y hook useTheme()
    │   ├── api/
    │   │   ├── httpClient.js                  # Cliente fetch con Bearer, contrato JSON y manejo de 401
    │   │   └── queryClient.js                 # Configuración global de TanStack Query
    │   ├── storage/
    │   │   ├── sessionStorage.js              # Persistencia segura con expo-secure-store
    │   │   └── tourStorage.js                 # Persistencia por usuario de guías rápidas ya vistas
    │   ├── utils/
    │   │   ├── dateFormatter.js               # Formateador global VE (DD-MM-YYYY · HH:MM) compatible con timestamptz PostgreSQL y Hermes
    │   │   └── paginacion.js                  # Utilidades de paginación incremental (deduplicarPorId, offset y reinicio a página 1)
    │   └── components/
    │       ├── BrandLogo.js                   # Logo oficial FichApp (directo / oscuro / emblema)
    │       ├── Input.js                       # Input ergonómico con contador, regla y validación reactiva
    │       ├── Button.js                      # Botón institucional por variantes
    │       ├── Toast.js                       # Notificación flotante institucional
    │       ├── Badge.js                       # Etiqueta semántica de estado (>= 11px)
    │       ├── MetricCard.js                  # Tarjeta uniforme de KPI con tabular-nums
    │       ├── ScreenHeader.js                # Cabecera institucional (hero | compact, textOnHero para modo oscuro)
    │       ├── StateView.js                   # Vista unificada de loading (Skeleton animado: lista | dashboard | detalle), empty y error
    │       ├── ConfirmBottomSheet.js          # Hoja inferior de confirmación (cero Alert.alert)
    │       ├── BottomNavBar.js                # Barra inferior flotante adaptada por rol (Hub & Spoke)
    │       ├── Select.js                      # Selector desplegable modal ergonómico (soporta buscable + FlatList)
    │       ├── SearchFilterBar.js             # Banda fija de búsqueda y filtros
    │       ├── DataCard.js                    # Tarjeta estándar de 3 zonas y máx. 2 acciones
    │       ├── FloatingActionButton.js        # Botón flotante único (+) en #26D3B4
    │       ├── ListPaginationFooter.js        # Pie discreto de paginación incremental (ActivityIndicator + "Mostrando X de Y")
    │       ├── FormModal.js                   # Bottom Sheet estándar de creación y edición (animationType="fade")
    │       ├── DatePicker.js                  # Calendario modal reutilizable (días, mes/año, rangos)
    │       ├── TimePicker.js                  # Selector de hora modal reutilizable (atajos 24h/12h + minutos)
    │       ├── ToggleCheck.js                 # Casilla booleana reutilizable para formularios
    │       ├── HelpBottomSheet.js             # Hoja inferior reutilizable de ayuda contextual por pantalla
    │       └── tour/
    │           ├── TourContext.js             # TourProvider, useTour() y useTourPantalla() (useFocusEffect + versionReset)
    │           ├── TourOverlay.js             # Montaje global de HelpBottomSheet desde TourContext
    │           └── TourHelpButton.js          # Botón circular discreto (?) variantes hero y compact
    └── features/                              # Módulos de negocio aislados
        ├── auth/
        │   ├── services/authService.js        # /api/v1/auth/login, /logout, /perfil
        │   ├── validators/loginValidator.js   # Reglas de usuario y clave compleja
        │   ├── context/AuthContext.js         # Estado global de sesión e hidratación
        │   ├── hooks/useLoginForm.js          # Mutación TanStack Query y manejo de lockout
        │   └── screens/LoginScreen.js         # Pantalla Login con Hero Split Azul Estadio
        ├── dashboard/
        │   ├── services/dashboardService.js   # Lectura por rol (Admin incl. KPIs/alertas financieras vs Entrenador aislado)
        │   ├── tour/dashboardTour.js          # Guías rápidas de Inicio (Admin y Entrenador)
        │   ├── hooks/useDashboard.js          # Queries en paralelo con TanStack Query + pull-to-refresh
        │   └── screens/DashboardScreen.js     # HubScreen Admin (Tasa BCV, KPIs reales, alertas) y Entrenador
        ├── usuarios/
        │   ├── services/usuarioService.js     # /api/v1/usuarios, /disponibilidad y /{id}/clave
        │   ├── tour/personalTour.js           # Guía rápida a demanda de Personal y Accesos
        │   ├── validators/usuarioValidator.js # Sanitización, prefijos VE, cédula, clave compleja y validación de reset
        │   ├── hooks/useUsuarios.js           # Query, filtros locales, mutaciones (incl. reset clave) e invalidación
        │   ├── components/UsuarioFormModal.js # Formulario 1 columna con debounce 400ms y acceso a reset de clave
        │   ├── components/RestablecerClavePersonalModal.js # Modal de reset de clave con revocación de sesiones y motivo auditado
        │   └── screens/PersonalScreen.js      # ListCrudScreen de personal (Admin / Entrenador) con guía (?)
        ├── deportivo/
        │   ├── services/estructuraService.js  # /api/v1/temporadas, /categorias, /equipos y /mis-equipos
        │   ├── validators/estructuraValidator.js # Sanitización, fechas ISO y reglas de estructura
        │   ├── hooks/useDeportivoHub.js       # Lectura aislada por rol (Admin vs Entrenador)
        │   ├── hooks/useEstructuraClub.js     # Queries, filtros locales y mutaciones con auto-invalidación
        │   ├── components/TemporadaFormModal.js # FormModal de temporadas FVF (Apertura/Clausura + DatePicker)
        │   ├── components/CategoriaFormModal.js # FormModal de categorías (Fútbol campo / sala + coherencia Sub/año base)
        │   ├── components/TransicionCategoriasModal.js # FormModal guiado de transición anual (promover o archivar + crear)
        │   ├── components/EquipoFormModal.js  # FormModal de equipos con selector de categoría activa
        │   ├── screens/DeportivoHubScreen.js  # HubScreen Admin y vista Planteles Entrenador
        │   └── screens/EstructuraClubScreen.js # ListCrudScreen con sub-tabs Temporadas / Categorías / Equipos
        ├── atletas/
        │   ├── services/atletaService.js      # /api/v1/jugadores, /disponibilidad y /ficha-medica
        │   ├── validators/atletaValidator.js  # Edad 3–80, cédula opcional V/E/P y ficha médica VE
        │   ├── hooks/useAtletas.js            # Queries, filtros locales, mutaciones y useFichaMedica
        │   ├── components/AtletaFormModal.js  # FormModal con DatePicker, ToggleCheck cédula y debounce 400ms
        │   ├── components/FichaMedicaModal.js # FormModal UPSERT ficha médica y certificado
        │   └── screens/AtletasScreen.js       # ListCrudScreen de atletas y acceso rápido a ficha médica
        ├── representantes/
        │   ├── services/representanteService.js # /api/v1/representantes y /jugadores/{id}/representantes
        │   ├── validators/representanteValidator.js # Documento V/E/P/J, teléfono VE obligatorio y parentescos
        │   ├── hooks/useRepresentantes.js     # Queries, filtros, mutaciones y verificación de parentesco exclusivo
        │   ├── components/RepresentanteFormModal.js # FormModal crear/editar con debounce 400ms
        │   ├── components/VinculosFamiliaresModal.js # FormModal N:M con Select buscable y unicidad madre/padre
        │   └── screens/RepresentantesScreen.js # ListCrudScreen de representantes y grupos familiares
        ├── planteles/
        │   ├── services/plantelService.js     # /api/v1/equipos/{id}/jugadores y /cuerpo-tecnico
        │   ├── validators/plantelValidator.js # Dorsales VARCHAR(5), posiciones fijas y roles técnicos
        │   ├── hooks/usePlanteles.js          # Lectura aislada por rol (Admin CRUD vs Entrenador consulta)
        │   ├── components/AsignarJugadorModal.js # FormModal Base/Refuerzo, Select buscable y posición fija
        │   ├── components/AsignarEntrenadorModal.js # FormModal asignación y cambio de rol técnico
        │   ├── components/FichaEmergenciaModal.js # Vista solo lectura de ficha médica + llamada rápida (tel:)
        │   └── screens/PlantelesScreen.js     # Pantalla unificada de nómina y cuerpo técnico por equipo
        ├── asistencia/
        │   ├── storage/asistenciaDb.js        # SQLite local (caché equipos/planteles + cola de sincronización)
        │   ├── tour/asistenciaTour.js         # Guía rápida Offline-First de pase de lista
        │   ├── services/asistenciaService.js  # /api/v1/asistencias/sesiones y /sincronizar
        │   ├── hooks/useConectividad.js       # Monitor NetInfo con auto-sincronización al reconectar
        │   ├── hooks/useAsistenciaCancha.js   # Lógica offline-first, precarga de planteles y sync en lote
        │   ├── hooks/useAsistenciaGlobal.js   # Lectura consolidada y filtros para Administrador
        │   ├── components/FilaAtletaAsistencia.js # Fila táctil de 1 toque (Presente / Falta / Justif. + nota)
        │   ├── components/MetadatosSesionModal.js # FormModal opcional de hora (TimePicker), lugar y notas
        │   ├── components/DetalleSesionModal.js   # Vista detalle atleta por atleta de una sesión
        │   ├── screens/AsistenciaScreen.js        # QuickActionScreen Entrenador (pase de lista + historial)
        │   └── screens/AsistenciaGlobalScreen.js  # Seguimiento consolidado de sesiones para Administrador
        └── finanzas/
            ├── services/finanzasService.js        # Cliente REST /api/v1/finanzas/* (tasas, políticas, becas, obligaciones, pagos, ledger, gastos)
            ├── tour/finanzasTour.js               # Guías rápidas a demanda de Hub de Finanzas y Cobros / Recibos PDF
            ├── utils/
            │   ├── exportarReciboPagoPdf.js       # Plantilla PDF comprobante de pago (LIGHT_COLORS + emitirPdfHtml)
            │   └── exportarEstadoCuentaPdf.js     # Plantilla PDF estado de cuenta familiar (LIGHT_COLORS + emitirPdfHtml)
            ├── validators/finanzasValidator.js    # Validación decimal/monetaria, formateo USD/VES/BCV y generador de claves de idempotencia
            ├── hooks/useFinanzas.js               # Queries y mutaciones TanStack Query (incl. usePagoDetalle) con invalidación cruzada
            ├── components/TasaCambioFormModal.js  # Carga manual de tasa USD/VES
            ├── components/PoliticaFormModal.js    # Creación/edición de política de cobranza y pronto-pago
            ├── components/ExcepcionFormModal.js   # Asignación de beca / exoneración a atleta
            ├── components/ObligacionFormModal.js  # Emisión individual de obligación
            ├── components/GenerarMensualidadesModal.js # Emisión en lote idempotente de mensualidades
            ├── components/ObligacionDetalleModal.js    # Desglose contable (v_estado_obligacion) y ajuste manual
            ├── components/RegistrarPagoModal.js   # Cobro bimonetario USD/VES, conversor rápido USD→Bs., distribución familiar y excedente
            ├── components/PagoDetalleModal.js     # Vista de comprobante confirmado/revertido y exportación PDF compartible
            ├── components/EstadoCuentaModal.js    # Resumen familiar (pendientes/vencidas/pagadas, abonos, saldo a favor) y PDF
            ├── components/SaldoFavorModal.js      # Libro mayor familiar y aplicación de crédito a obligaciones
            ├── components/MotivoAnulacionModal.js # Reversión no destructiva / anulación con motivo auditable
            ├── components/GastoFormModal.js       # Registro bimonetario de egresos operativos
            ├── screens/FinanzasHubScreen.js       # HubScreen de Finanzas (Tasa BCV + 4 KPIs + navegación por operación y configuración)
            ├── screens/FinanzasConfigScreen.js    # ListCrudScreen con sub-tabs Tasas BCV / Políticas / Becas
            ├── screens/ObligacionesScreen.js      # ListCrudScreen de obligaciones con emisión en lote
            ├── screens/CobrosScreen.js            # ListCrudScreen (Pagos / Saldo a favor) con recibos PDF, estado de cuenta y guía (?)
            └── screens/EgresosScreen.js           # ListCrudScreen de egresos operativos y anulaciones
        ├── auditoria/
        │   ├── services/auditoriaService.js       # Cliente REST /api/v1/auditoria (listado, filtros y detalle)
        │   ├── validators/auditoriaFormatter.js   # Clasificación por dominio, etiquetas legibles y formato fecha/hora
        │   ├── hooks/useAuditoria.js              # Queries TanStack Query para bitácora y catálogo de filtros
        │   ├── components/AuditoriaDetalleModal.js # FormModal de solo lectura con detalles humanos en español
        │   └── screens/AuditoriaScreen.js         # ListCrudScreen cronológica inmutable (Gestión → Auditoría)
        ├── reportes/
        │   ├── services/reportesService.js        # Cliente REST /api/v1/reportes/{finanzas,asistencia,deportivo}
        │   ├── hooks/useCatalogosReportes.js      # Catálogos de temporadas, categorías, equipos y entrenadores
        │   ├── hooks/useReporteFinanzas.js        # Query y presets de fechas del reporte financiero
        │   ├── hooks/useReporteAsistencia.js      # Query, agrupación y filtros combinables de asistencia
        │   ├── hooks/useReporteDeportivo.js       # Query y filtros combinables del reporte deportivo
        │   ├── utils/emitirPdfHtml.js             # Emisión PDF vía expo-print + expo-sharing con fallback nativo
        │   ├── utils/exportarReporteFinanzasPdf.js # Plantilla PDF financiera (LIGHT_COLORS)
        │   ├── utils/exportarReporteAsistenciaPdf.js # Plantilla PDF de asistencia (LIGHT_COLORS)
        │   ├── utils/exportarReporteDeportivoPdf.js # Plantilla PDF deportiva (LIGHT_COLORS)
        │   ├── components/SelectorTabsReporte.js  # Selector de pestañas Finanzas / Asistencia / Deportivo
        │   ├── components/BarrasComparativasView.js # Gráfico nativo View (Ingresos vs Egresos 6 meses)
        │   ├── components/BarrasHorizontalesView.js # Gráfico nativo View de barras horizontales proporcionales
        │   ├── components/BarraCarteraView.js     # Barra apilada horizontal de composición de cartera
        │   ├── components/BarraApiladaView.js     # Barra apilada horizontal reutilizable (Asistencia / Deportivo)
        │   ├── components/BarrasAsistenciaTendenciaView.js # Gráfico nativo View de tendencia semanal/mensual
        │   ├── components/ReporteAsistenciaTab.js # Pestaña Asistencia (KPIs, tendencia, equipos, entrenadores y alertas)
        │   ├── components/ReporteDeportivoTab.js  # Pestaña Deportivo (categoría, modalidad, planteles y ficha médica)
        │   └── screens/ReportesFinanzasScreen.js  # Contenedor de Reportes con ScreenHeader, tabs y exportación PDF dinámica
        ├── perfil/
        │   ├── validators/perfilValidator.js      # Validación de datos personales, prefijos VE y contraseña segura
        │   ├── tour/sesionesTour.js               # Guía rápida contextual de Sesiones activas (?)
        │   ├── components/EditarPerfilModal.js    # FormModal de edición de nombre, apellido, correo y teléfono VE
        │   ├── components/CambiarClaveModal.js    # FormModal de cambio de contraseña con cierre de otras sesiones
        │   ├── components/SesionesActivasModal.js # Bottom Sheet de dispositivos activos y revocación remota puntual
        │   └── screens/PerfilScreen.js            # DetailScreen DMR Stack (identidad, cuenta, seguridad, sesiones, tema y logout)
        ├── notificaciones/
        │   ├── storage/notificacionesStorage.js   # Persistencia local por usuario de IDs leídos (SecureStore / localStorage, máx. 150)
        │   ├── services/notificacionesService.js  # Cliente REST /api/v1/notificaciones y /api/v1/backoffice/notificaciones
        │   ├── tour/notificacionesTour.js         # Guía rápida contextual del centro de notificaciones (?)
        │   ├── hooks/useNotificaciones.js         # TanStack Query (staleTime 60s), AppState, SQLite offline entrenador y lectura local
        │   └── components/NotificacionesModal.js  # Bottom Sheet reutilizable con severidad, badges, HelpBottomSheet y navegación directa
        └── backoffice/
            ├── services/backofficeService.js      # Cliente REST /api/v1/backoffice/* (resumen, academias, admins, reset clave y auditoría global)
            ├── validators/backofficeValidator.js  # Validación de academias, RIF, zona horaria, admins y restablecimiento de clave
            ├── hooks/useBackoffice.js             # Queries y mutaciones TanStack Query con invalidación cruzada
            ├── components/AcademiaFormModal.js    # FormModal crear/editar academia + admin inicial opcional (debounce 400ms)
            ├── components/CambiarEstadoAcademiaModal.js # FormModal cambio de estado (activo/suspendido/inactivo) con aviso de revocación
            ├── components/AdminAcademiaFormModal.js # FormModal crear/editar administrador por academia (debounce 400ms)
            ├── components/RestablecerClaveModal.js # FormModal reset de contraseña de administrador con revocación de sesiones
            ├── screens/BackofficeDashboardScreen.js # HubScreen global SaaS para Superadmin (KPIs, alertas y academias recientes)
            ├── screens/AcademiasScreen.js         # ListCrudScreen global de academias
            ├── screens/AcademiaDetalleScreen.js   # DetailScreen de academia + CRUD y reset de clave de sus administradores
            └── screens/AuditoriaGlobalScreen.js   # ListCrudScreen de auditoría cross-tenant filtrable por academia y dominio
```