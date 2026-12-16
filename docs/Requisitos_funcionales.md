# Requisitos Funcionales (RF) — FichApp

Documento de especificación funcional alineado al esquema relacional en PostgreSQL (`seguridad` y `negocio`).

---

## Módulo 1: Seguridad, Acceso y Multi-Tenancy (`seguridad`)

- **RF-SEG-01: Autenticación por Nombre de Usuario**  
  Permitir el inicio de sesión enviando `nombre_usuario` (insensible a mayúsculas/minúsculas) y `clave`. El sistema validará credenciales mediante `password_verify()` contra `seguridad.usuario.clave_hash` y verificará que el usuario y su academia (si aplica) tengan `estado = 'activo'`.
- **RF-SEG-02: Mitigación de Fuerza Bruta (Lockout)**  
  Registrar intentos fallidos en `seguridad.rate_limit` mediante clave compuesta (`login:ip:...` o `login:user:...`). Al alcanzar 5 fallos dentro de una ventana de 15 minutos (`ventana_inicia_en`), bloquear temporalmente el acceso estableciendo `bloqueado_hasta`.
- **RF-SEG-03: Emisión y Revocación de Sesiones con Estado**  
  Generar un token Bearer criptográfico cuyo hash SHA-256 se almacena en `seguridad.sesion_token.token_hash` con vigencia de 30 días (`expira_en`), capturando `ip_origen` y `user_agent`. Permitir revocación individual (`revocado_en = CURRENT_TIMESTAMP`) o cierre masivo de sesiones del usuario (`id_usuario`).
- **RF-SEG-04: Aislamiento Multi-Tenant Estricto**  
  Inyectar en el contexto de ejecución el `id_academia` del usuario autenticado. Toda consulta de lectura o escritura en el esquema `negocio` debe filtrar obligatoriamente por `id_academia` (a excepción del rol global `superadmin` donde `id_academia IS NULL`).
- **RF-SEG-05: Bitácora de Auditoría Polimórfica**  
  Registrar de forma inmutable en `seguridad.registro_auditoria` toda operación crítica (reversos financieros, becas, anulaciones, cambios de rol) almacenando `id_academia`, `id_usuario`, `accion`, `tipo_entidad`, `id_entidad` y los detalles contextuales en `metadatos` (`JSONB`).

---

## Módulo 2: Estructura Deportiva, Atletas y Familias (`negocio`)

- **RF-DEP-01: Gestión de Temporadas**  
  Registrar ciclos deportivos en `negocio.temporada` clasificados por `anio` y `periodo` (`apertura`, `clausura`, `anual`), garantizando mediante índice único parcial que solo exista una temporada activa simultánea por academia (`es_activa = TRUE`).
- **RF-DEP-02: Inscripción de Atletas (Cédula Opcional)**  
  Registrar jugadores en `negocio.jugador` con datos civiles esenciales (`nombre`, `apellido`, `fecha_nacimiento`, `genero`, `estado`). Para categorías infantiles, permitir que `tipo_cedula` y `cedula` sean `NULL`; de suministrarse, validar unicidad dentro de la academia.
- **RF-DEP-03: Ficha Médica Satélite (Carga Diferida)**  
  Permitir la creación y actualización opcional (`UPSERT`) de `negocio.ficha_medica` vinculada al atleta en relación 1:0..1 (`id_jugador` como PK), registrando `grupo_sanguineo`, `alergias`, `condicion_medica`, `contacto_emergencia`, `numero_emergencia` y `fecha_certificado_medico`.
- **RF-DEP-04: Vinculación Familiar N:M**  
  Asociar atletas con representantes en `negocio.jugador_representante`, reutilizando registros de `negocio.representante` existentes por `(id_academia, tipo_cedula, cedula)` y definiendo `parentesco` (`padre`, `madre`, `tutor_legal`, `abuelo`, `abuela`, `tio`, `tia`, `otro`) y `es_contacto_principal`.
- **RF-DEP-05: Conformación de Planteles y Refuerzos**  
  Asignar jugadores en `negocio.asignacion_jugador_equipo` a un único equipo con `tipo_asignacion = 'base'` por temporada. Permitir asignaciones adicionales con `tipo_asignacion = 'refuerzo'` en equipos de categorías superiores, soportando `dorsal` alfanumérico (`VARCHAR(5)`, ej. `10B`) y `posicion`.
- **RF-DEP-06: Asignación de Cuerpo Técnico**  
  Vincular usuarios con rol entrenador a planteles deportivos por temporada en `negocio.asignacion_entrenador_equipo`, especificando `rol_cuerpo_tecnico` (`principal`, `asistente`, `preparador_fisico`, `entrenador_porteros`).

---

## Módulo 3: Operación en Cancha — Asistencia Offline-First (`negocio`)

- **RF-ASI-01: Apertura de Sesión de Práctica**  
  Crear sesiones de entrenamiento en `negocio.sesion_asistencia` por `id_equipo`, `id_temporada` y `fecha`. El sistema impedirá duplicados para el mismo equipo en el mismo día calendario.
- **RF-ASI-02: Pase de Lista Individual**  
  Registrar la asistencia de cada atleta en `negocio.registro_asistencia` bajo los estados `asistio`, `no_asistio` o `justificado`, admitiendo `observaciones`.
- **RF-ASI-03: Sincronización Idempotente en Lote**  
  Recibir lotes de sesiones y registros de asistencia generados offline en SQLite móvil (con UUIDs generados en el cliente) y procesarlos en PostgreSQL mediante transacciones `UPSERT` (`ON CONFLICT (id) DO UPDATE`), actualizando `sincronizado_en`.

---

## Módulo 4: Motor Financiero y Cobranzas (`negocio`)

- **RF-FIN-01: Tasas de Cambio Bimonetarias**  
  Registrar cotizaciones oficiales BCV (`USD`/`VES`) en `negocio.tasa_cambio`. Toda operación en bolívares debe congelar `id_tasa_cambio` y `valor_tasa_aplicada` en la fila de la transacción de forma inmutable.
- **RF-FIN-02: Parametrización de Políticas de Cobranza**  
  Configurar montos base por academia en `negocio.politica_cobranza` (`monto_ordinario_usd`, `dia_vencimiento_ordinario`). Permitir activar o desactivar el pronto-pago (`aplica_pronto_pago`); si está activo, exigir `monto_pronto_pago_usd < monto_ordinario_usd` y `dia_limite_pronto_pago < dia_vencimiento_ordinario`.
- **RF-FIN-03: Excepciones Arancelarias (Becas)**  
  Asignar en `negocio.excepcion_cobro_jugador` beneficios de `tarifa_reducida` o `exoneracion` a atletas específicos, con vigencia temporal, motivo y autorización condicional de pronto-pago.
- **RF-FIN-04: Emisión Idempotente de Obligaciones y Cálculo de Saldos**  
  Generar cuentas por cobrar en `negocio.obligacion` clasificadas por `concepto` (`mensualidad`, `inscripcion`, `uniforme`, `torneo`, `otro`). Impedir duplicados de `mensualidad` para el mismo atleta y `periodo_inicio`. **Nota de arquitectura:** La tabla no almacena columna de saldo estático; todo saldo exigible se consulta a través de la vista contable `negocio.v_estado_obligacion`.
- **RF-FIN-05: Asentamiento de Ingresos de Caja Real**  
  Registrar cobros en `negocio.pago` (`USD` o `VES`) vinculados a `id_representante`, exigiendo `clave_idempotencia` única, `metodo_pago` estrictamente de caja real (`pago_movil`, `transferencia_bancaria`, `efectivo_usd`, `efectivo_ves`, `zelle`), `fecha_recepcion` y `referencia`.
- **RF-FIN-06: Imputación Flexible y Pagos Familiares**  
  Distribuir el `equivalente_usd` de un pago entre una o múltiples obligaciones pendientes del grupo familiar mediante registros en `negocio.imputacion_pago` con `estado = 'aplicada'`.
- **RF-FIN-07: Pronto-Pago Fraccionado Automatizado**  
  Evaluar la suma de imputaciones activas sobre una obligación con `estado_pronto_pago = 'disponible'`. Si dentro de `fecha_limite_pronto_pago` la suma acumulada alcanza `monto_pronto_pago_usd`, insertar automáticamente un registro en `negocio.ajuste_obligacion` con `tipo_ajuste = 'descuento_pronto_pago'` por la diferencia, cambiar `estado_pronto_pago` a `'conseguido'` y marcar la obligación como `'pagada'`.
- **RF-FIN-08: Gestión de Excedentes en Libro Mayor (Ledger)**  
  Si el `equivalente_usd` de un pago supera el total imputado, asentar el remanente como `ingreso_excedente` en `negocio.movimiento_saldo_favor`. Permitir aplicar ese crédito a deudas futuras mediante movimientos de tipo `consumo_obligacion` y su correspondiente ajuste/amortización, sin alterar el reporte de ingresos de caja en `negocio.pago`.
- **RF-FIN-09: Reversión Contable No Destructiva**  
  Prohibir el borrado físico (`DELETE`) en tablas financieras. Toda anulación debe cambiar `negocio.pago.estado` a `'revertido'`, pasar sus imputaciones a `'revertida'`, insertar asientos inversos (`reversion_ingreso`) en `negocio.movimiento_saldo_favor` si aplica, y revocar descuentos de pronto-pago en `negocio.ajuste_obligacion` si el monto válido decae.
- **RF-FIN-10: Egresos Operativos de la Academia**  
  Registrar compras y pagos directos de la administración en `negocio.gasto` (`material_deportivo`, `nomina_entrenadores`, `logistica`, `mantenimiento`, `otro`), soportando registro bimonetario con tasa congelada, `clave_idempotencia` y anulación auditable (`estado = 'anulado'`).