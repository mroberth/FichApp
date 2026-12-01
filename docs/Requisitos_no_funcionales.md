# Requisitos No Funcionales (RNF) y Reglas de Arquitectura — FichApp

Especificación de atributos de calidad bajo el estándar **ISO/IEC 25010** y directrices técnicas obligatorias para la generación de código.

---

## 1. Mapa de Decisiones Arquitectónicas

| Atributo de Calidad (ISO 25010) | Requisito No Funcional Implícito en FichApp | Decisión Arquitectónica Tomada |
| :--- | :--- | :--- |
| **Integridad de Datos** | Cero tolerancia a desajustes contables o pérdida de historial financiero. | Prohibición de `DELETE` en tablas monetarias; uso de libro mayor (`negocio.movimiento_saldo_favor`) y vista `negocio.v_estado_obligacion`. |
| **Precisión Numérica** | Erradicación absoluta de errores de redondeo de punto flotante IEEE 754. | Uso de `NUMERIC(12,2)` / `NUMERIC(18,8)` en PostgreSQL y extensión `bcmath` en PHP 8.5. |
| **Seguridad / Aislamiento** | Aislamiento hermético de datos entre academias (Multi-tenancy). | Restricciones e índices compuestos con `id_academia` en todas las tablas operativas. |
| **Disponibilidad / Resiliencia** | Capacidad operativa en canchas deportivas con conectividad precaria. | Arquitectura *Offline-First* con persistencia local en SQLite y sincronización `UPSERT` por UUID. |
| **Seguridad de Acceso** | Mitigación contra ataques de diccionario y fuerza bruta en login. | Tabla `seguridad.rate_limit` con ventana fija y bloqueo temporal (`bloqueado_hasta`) antes de evaluar contraseñas. |

---

## 2. Matriz Estándar de Requisitos No Funcionales (RNF)

### RNF-01: Seguridad en Reposo y Tránsito (Confidencialidad)
- Toda credencial de acceso debe almacenarse usando funciones criptográficas nativas de PHP (`password_hash()`) con algoritmo `bcrypt` (costo >= 12) o `Argon2id`.
- Toda comunicación cliente-servidor (React Native <-> Apache/PHP) debe cursarse exclusivamente sobre protocolo HTTPS con cifrado TLS 1.3.

### RNF-02: Precisión Aritmética Financiera (Fiabilidad)
- Las operaciones de cálculo de saldo, conversión de tasa BCV e imputación tienen prohibido utilizar tipos de punto flotante nativos (`float` / `double` en PHP).
- Todo cálculo monetario debe procesarse mediante funciones de precisión arbitraria (`bcmath`) operando sobre cadenas decimales con escala fija de 2 decimales para montos en USD/VES y 8 decimales para tasas de cambio.

### RNF-03: Tolerancia a Desconexión (Disponibilidad / Usabilidad)
- El módulo móvil de pase de lista debe permitir la ejecución completa de lectura de plantel y marcado de asistencia sin conexión activa a internet, persistiendo en SQLite local.
- La cola de sincronización debe resolver reintentos automáticamente sin duplicar registros en el servidor mediante idempotencia transaccional.

### RNF-04: Rendimiento y Tiempos de Respuesta (Eficiencia)
- El 95% de las peticiones de consulta estándar a la API deben responder con un tiempo de servidor (TTFB) inferior a 200 ms bajo condiciones de red estables.
- La vista de saldo contable (`negocio.v_estado_obligacion`) debe resolver consultas filtradas por `id_academia` e `id_jugador` o `id_obligacion` en menos de 50 ms en PostgreSQL.

### RNF-05: Integridad Transaccional y No Repudio (Responsabilidad)
- Ningún endpoint de cobro, imputación o reversión puede ejecutar mutaciones aisladas; toda operación financiera compuesta debe ejecutarse dentro de una transacción atómica de base de datos (`PDO::beginTransaction()`, `commit()`, `rollBack()`).
- Toda mutación crítica debe emitir un asiento obligatorio en `seguridad.registro_auditoria` dentro de la misma transacción.

### RNF-06: Mantenibilidad, Modularidad y Convenciones de Código (Portabilidad)
- **Arquitectura Backend (PHP 8.5):** Separación estricta en 4 capas: `DTO` (validación y transporte tipado) -> `Controller` (manejo HTTP delgado) -> `Service` (lógica de negocio y transacciones) -> `Repository` (consultas SQL puras mediante `PDO` con *Prepared Statements*, sin ORMs pesados).
- **Convenciones SQL Inquebrantables:**
  1. Nombres de esquemas, tablas y columnas estrictamente en **español** y en **singular** (ej. `seguridad.usuario`, `negocio.jugador`, `negocio.obligacion`).
  2. Toda clave foránea debe llevar el prefijo **`id_`** delante del nombre de la entidad (ej. `id_academia`, `id_jugador`, `id_usuario`, `id_entidad`). Jamás usar el sufijo `_id`.
  3. Las columnas `actualizado_en` son gestionadas automáticamente por el trigger `seguridad.actualizar_timestamp()` en PostgreSQL.
- **Arquitectura Frontend (React Native + Expo SDK 58):** JavaScript puro desacoplado de la lógica de negocio; actúa exclusivamente como consumidor de la API REST y gestor de estado local/SQLite.