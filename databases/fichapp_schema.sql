-- ============================================================================
-- PROYECTO: FichApp (Gestor de Academias Deportivas)
-- ESQUEMA COMPLETO Y REFACTORIZADO DE BASE DE DATOS
-- Motor: PostgreSQL 16+
-- Convenciones: Tablas en singular, prefijo id_ para FKs, nombres en español.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 0. CONFIGURACIÓN PREVIA Y ESQUEMAS
-- ----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS seguridad;
CREATE SCHEMA IF NOT EXISTS negocio;

-- Función genérica para actualización automática de timestamps
CREATE OR REPLACE FUNCTION seguridad.actualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ESQUEMA: SEGURIDAD
-- ============================================================================

-- 1. TABLA: academia (Tenants de la plataforma SaaS)
CREATE TABLE seguridad.academia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(150) NOT NULL,
    documento_fiscal VARCHAR(30) NULL,
    logo_url TEXT NULL,
    telefono VARCHAR(30) NULL,
    correo VARCHAR(150) NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' 
        CHECK (estado IN ('activo', 'suspendido', 'inactivo')),
    zona_horaria VARCHAR(50) NOT NULL DEFAULT 'America/Caracas',
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_academia_estado ON seguridad.academia(estado);

-- 2. TABLA: rol (Catálogo de perfiles)
CREATE TABLE seguridad.rol (
    id SMALLSERIAL PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    nombre VARCHAR(50) NOT NULL,
    descripcion TEXT NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO seguridad.rol (codigo, nombre, descripcion) VALUES
    ('superadmin', 'Superadministrador', 'Control global de la plataforma SaaS y gestión de tenants'),
    ('administrador', 'Administrador de Academia', 'Gestión integral deportiva, directiva, cobranza y caja'),
    ('entrenador', 'Entrenador / Cuerpo Técnico', 'Gestión de planteles asignados y asistencia en cancha')
ON CONFLICT (codigo) DO NOTHING;

-- 3. TABLA: usuario (Cuentas de acceso de personal y superadmin)
CREATE TABLE seguridad.usuario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_rol SMALLINT NOT NULL REFERENCES seguridad.rol(id) ON DELETE RESTRICT,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    tipo_cedula CHAR(1) NOT NULL DEFAULT 'V' CHECK (tipo_cedula IN ('V', 'E', 'P', 'J')),
    cedula VARCHAR(20) NOT NULL,
    nombre_usuario VARCHAR(50) NOT NULL,
    correo VARCHAR(150) NULL,
    telefono VARCHAR(30) NULL,
    clave_hash VARCHAR(255) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' 
        CHECK (estado IN ('activo', 'inactivo', 'bloqueado')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uq_usuario_login_academia 
    ON seguridad.usuario (id_academia, LOWER(nombre_usuario)) 
    WHERE id_academia IS NOT NULL;

CREATE UNIQUE INDEX uq_superadmin_login 
    ON seguridad.usuario (LOWER(nombre_usuario)) 
    WHERE id_academia IS NULL;

CREATE UNIQUE INDEX uq_usuario_cedula_academia 
    ON seguridad.usuario (id_academia, tipo_cedula, cedula) 
    WHERE id_academia IS NOT NULL;

CREATE INDEX idx_usuario_listado ON seguridad.usuario (id_academia, id_rol, estado);

-- 4. TABLA: sesion_token (Tokens de sesión tipo Bearer con estado)
CREATE TABLE seguridad.sesion_token (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_usuario UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    ip_origen VARCHAR(45) NULL,
    user_agent TEXT NULL,
    expira_en TIMESTAMPTZ NOT NULL,
    ultimo_uso_en TIMESTAMPTZ NULL,
    revocado_en TIMESTAMPTZ NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sesion_usuario_expira ON seguridad.sesion_token(id_usuario, expira_en);

-- 5. TABLA: rate_limit (Protección contra fuerza bruta con bloqueo temporal)
CREATE TABLE seguridad.rate_limit (
    clave VARCHAR(150) PRIMARY KEY,
    intentos SMALLINT NOT NULL DEFAULT 1,
    bloqueado_hasta TIMESTAMPTZ NULL,
    ventana_inicia_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rate_limit_bloqueo ON seguridad.rate_limit(bloqueado_hasta) 
    WHERE bloqueado_hasta IS NOT NULL;

-- 6. TABLA: registro_auditoria (Trazabilidad polimórfica)
CREATE TABLE seguridad.registro_auditoria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_usuario UUID NULL REFERENCES seguridad.usuario(id) ON DELETE SET NULL,
    accion VARCHAR(100) NOT NULL,
    tipo_entidad VARCHAR(50) NOT NULL,
    id_entidad UUID NOT NULL,
    metadatos JSONB NOT NULL DEFAULT '{}'::jsonb,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auditoria_academia_fecha ON seguridad.registro_auditoria(id_academia, creado_en DESC);
CREATE INDEX idx_auditoria_entidad ON seguridad.registro_auditoria(id_academia, tipo_entidad, id_entidad);

-- ============================================================================
-- ESQUEMA: NEGOCIO — BLOQUE 1: ESTRUCTURA DEPORTIVA, ATLETAS Y FAMILIAS
-- ============================================================================

-- 7. TABLA: temporada (Ciclos deportivos: Apertura / Clausura)
CREATE TABLE negocio.temporada (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    nombre VARCHAR(50) NOT NULL,
    anio SMALLINT NOT NULL CHECK (anio >= 2020),
    periodo VARCHAR(20) NOT NULL CHECK (periodo IN ('apertura', 'clausura', 'anual')),
    es_activa BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_temporada_academia_nombre UNIQUE (id_academia, nombre)
);

CREATE UNIQUE INDEX uq_temporada_activa_academia 
    ON negocio.temporada (id_academia) 
    WHERE es_activa = TRUE;

-- 8. TABLA: categoria (Divisiones formativas por edad y modalidad)
CREATE TABLE negocio.categoria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    nombre VARCHAR(50) NOT NULL,
    modalidad VARCHAR(30) NOT NULL DEFAULT 'futbol_campo' 
        CHECK (modalidad IN ('futbol_campo', 'futbol_sala')),
    anio_base SMALLINT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' 
        CHECK (estado IN ('activo', 'inactivo')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_categoria_nombre_academia UNIQUE (id_academia, nombre, modalidad)
);

-- 9. TABLA: equipo (Planteles dentro de una categoría)
CREATE TABLE negocio.equipo (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_categoria UUID NOT NULL REFERENCES negocio.categoria(id) ON DELETE RESTRICT,
    nombre VARCHAR(50) NOT NULL,
    genero VARCHAR(20) NOT NULL DEFAULT 'masculino' 
        CHECK (genero IN ('masculino', 'femenino', 'mixto')),
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' 
        CHECK (estado IN ('activo', 'inactivo')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_equipo_academia_categoria UNIQUE (id_academia, id_categoria, nombre)
);

-- 10. TABLA: representante (Padres y tutores legales)
CREATE TABLE negocio.representante (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    tipo_cedula CHAR(1) NOT NULL DEFAULT 'V' CHECK (tipo_cedula IN ('V', 'E', 'P', 'J')),
    cedula VARCHAR(20) NOT NULL,
    telefono VARCHAR(30) NOT NULL,
    correo VARCHAR(150) NULL,
    direccion TEXT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' 
        CHECK (estado IN ('activo', 'inactivo')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uq_representante_cedula 
    ON negocio.representante (id_academia, tipo_cedula, cedula);

CREATE INDEX idx_representante_busqueda 
    ON negocio.representante (id_academia, apellido, nombre);

-- 11. TABLA: jugador (Atletas - Datos civiles y deportivos indispensables)
CREATE TABLE negocio.jugador (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE NOT NULL,
    tipo_cedula CHAR(1) NULL CHECK (tipo_cedula IN ('V', 'E', 'P')),
    cedula VARCHAR(20) NULL,
    genero CHAR(1) NOT NULL DEFAULT 'M' CHECK (genero IN ('M', 'F')),
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' 
        CHECK (estado IN ('activo', 'inactivo', 'retirado')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    eliminado_en TIMESTAMPTZ NULL
);

CREATE UNIQUE INDEX uq_jugador_cedula 
    ON negocio.jugador (id_academia, tipo_cedula, cedula) 
    WHERE cedula IS NOT NULL;

CREATE INDEX idx_jugador_busqueda 
    ON negocio.jugador (id_academia, apellido, nombre);

-- 12. TABLA: ficha_medica (Historial clínico y emergencias - Relación 1:0..1)
CREATE TABLE negocio.ficha_medica (
    id_jugador UUID PRIMARY KEY REFERENCES negocio.jugador(id) ON DELETE CASCADE,
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    grupo_sanguineo VARCHAR(5) NULL,
    alergias TEXT NULL,
    condicion_medica TEXT NULL,
    contacto_emergencia VARCHAR(100) NULL,
    numero_emergencia VARCHAR(30) NULL,
    fecha_certificado_medico DATE NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ficha_medica_academia 
    ON negocio.ficha_medica (id_academia);

-- 13. TABLA: jugador_representante (Vínculo familiar N:M)
CREATE TABLE negocio.jugador_representante (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_jugador UUID NOT NULL REFERENCES negocio.jugador(id) ON DELETE CASCADE,
    id_representante UUID NOT NULL REFERENCES negocio.representante(id) ON DELETE RESTRICT,
    parentesco VARCHAR(30) NOT NULL DEFAULT 'padre' 
        CHECK (parentesco IN ('padre', 'madre', 'tutor_legal', 'abuelo', 'abuela', 'tio', 'tia', 'otro')),
    es_contacto_principal BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_jugador_representante UNIQUE (id_academia, id_jugador, id_representante)
);

CREATE INDEX idx_jugador_rep_representante 
    ON negocio.jugador_representante (id_academia, id_representante);

-- 14. TABLA: asignacion_jugador_equipo (Rosters de temporada, dorsales y refuerzos)
CREATE TABLE negocio.asignacion_jugador_equipo (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_jugador UUID NOT NULL REFERENCES negocio.jugador(id) ON DELETE CASCADE,
    id_equipo UUID NOT NULL REFERENCES negocio.equipo(id) ON DELETE RESTRICT,
    id_temporada UUID NOT NULL REFERENCES negocio.temporada(id) ON DELETE RESTRICT,
    tipo_asignacion VARCHAR(20) NOT NULL DEFAULT 'base' 
        CHECK (tipo_asignacion IN ('base', 'refuerzo')),
    dorsal VARCHAR(5) NULL,
    posicion VARCHAR(30) NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_jugador_equipo_temporada UNIQUE (id_academia, id_jugador, id_equipo, id_temporada)
);

CREATE UNIQUE INDEX uq_jugador_equipo_base_temporada 
    ON negocio.asignacion_jugador_equipo (id_academia, id_jugador, id_temporada) 
    WHERE tipo_asignacion = 'base';

CREATE INDEX idx_asig_equipo_temporada 
    ON negocio.asignacion_jugador_equipo (id_academia, id_equipo, id_temporada);

-- 15. TABLA: asignacion_entrenador_equipo (Cuerpo técnico asignado a planteles)
CREATE TABLE negocio.asignacion_entrenador_equipo (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_usuario UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE RESTRICT,
    id_equipo UUID NOT NULL REFERENCES negocio.equipo(id) ON DELETE RESTRICT,
    id_temporada UUID NOT NULL REFERENCES negocio.temporada(id) ON DELETE RESTRICT,
    rol_cuerpo_tecnico VARCHAR(30) NOT NULL DEFAULT 'principal' 
        CHECK (rol_cuerpo_tecnico IN ('principal', 'asistente', 'preparador_fisico', 'entrenador_porteros')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_entrenador_equipo_temporada UNIQUE (id_academia, id_usuario, id_equipo, id_temporada)
);

CREATE INDEX idx_asig_entrenador_usuario 
    ON negocio.asignacion_entrenador_equipo (id_academia, id_usuario);

-- ============================================================================
-- ESQUEMA: NEGOCIO — BLOQUE 2: OPERACIÓN EN CANCHA (ASISTENCIA OFFLINE-FIRST)
-- ============================================================================

-- 16. TABLA: sesion_asistencia (Entrenamientos en cancha)
CREATE TABLE negocio.sesion_asistencia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_equipo UUID NOT NULL REFERENCES negocio.equipo(id) ON DELETE RESTRICT,
    id_temporada UUID NOT NULL REFERENCES negocio.temporada(id) ON DELETE RESTRICT,
    fecha DATE NOT NULL,
    hora_inicio TIME NULL,
    lugar VARCHAR(150) NULL,
    observaciones TEXT NULL,
    id_usuario_creador UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE RESTRICT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sincronizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uq_sesion_equipo_fecha 
    ON negocio.sesion_asistencia (id_academia, id_equipo, fecha);

CREATE INDEX idx_sesion_equipo_fecha 
    ON negocio.sesion_asistencia (id_academia, id_equipo, fecha DESC);

-- 17. TABLA: registro_asistencia (Pase de lista individual)
CREATE TABLE negocio.registro_asistencia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_sesion_asistencia UUID NOT NULL REFERENCES negocio.sesion_asistencia(id) ON DELETE CASCADE,
    id_jugador UUID NOT NULL REFERENCES negocio.jugador(id) ON DELETE RESTRICT,
    estado_asistencia VARCHAR(20) NOT NULL 
        CHECK (estado_asistencia IN ('asistio', 'no_asistio', 'justificado')),
    observaciones TEXT NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_asistencia_sesion_jugador UNIQUE (id_sesion_asistencia, id_jugador)
);

CREATE INDEX idx_asistencia_jugador 
    ON negocio.registro_asistencia (id_academia, id_jugador, estado_asistencia);

-- ============================================================================
-- ESQUEMA: NEGOCIO — BLOQUE 3: MOTOR FINANCIERO Y CONTABLE
-- ============================================================================

-- 18. TABLA: tasa_cambio (Histórico oficial bimonetario BCV)
CREATE TABLE negocio.tasa_cambio (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NULL REFERENCES seguridad.academia(id) ON DELETE CASCADE,
    moneda_base CHAR(3) NOT NULL DEFAULT 'USD',
    moneda_cotizada CHAR(3) NOT NULL DEFAULT 'VES',
    valor_tasa NUMERIC(18,8) NOT NULL CHECK (valor_tasa > 0),
    vigente_desde TIMESTAMPTZ NOT NULL,
    fuente VARCHAR(50) NOT NULL DEFAULT 'BCV',
    id_usuario_registro UUID NULL REFERENCES seguridad.usuario(id) ON DELETE SET NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tasa_cambio_reciente 
    ON negocio.tasa_cambio (moneda_base, moneda_cotizada, vigente_desde DESC);

-- 19. TABLA: politica_cobranza (Configuración de cuotas por academia)
CREATE TABLE negocio.politica_cobranza (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    nombre VARCHAR(100) NOT NULL DEFAULT 'Mensualidad Estándar',
    monto_ordinario_usd NUMERIC(12,2) NOT NULL CHECK (monto_ordinario_usd > 0),
    aplica_pronto_pago BOOLEAN NOT NULL DEFAULT FALSE,
    monto_pronto_pago_usd NUMERIC(12,2) NULL,
    dia_limite_pronto_pago SMALLINT NULL CHECK (dia_limite_pronto_pago BETWEEN 1 AND 28),
    dia_vencimiento_ordinario SMALLINT NOT NULL DEFAULT 28 CHECK (dia_vencimiento_ordinario BETWEEN 1 AND 31),
    vigente_desde DATE NOT NULL DEFAULT CURRENT_DATE,
    vigente_hasta DATE NULL,
    id_usuario_creador UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE RESTRICT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_politica_pronto_pago_coherente CHECK (
        (aplica_pronto_pago = FALSE) OR 
        (aplica_pronto_pago = TRUE AND monto_pronto_pago_usd IS NOT NULL AND monto_pronto_pago_usd < monto_ordinario_usd AND dia_limite_pronto_pago < dia_vencimiento_ordinario)
    )
);

CREATE INDEX idx_politica_vigencia 
    ON negocio.politica_cobranza (id_academia, vigente_desde, vigente_hasta);

-- 20. TABLA: excepcion_cobro_jugador (Becas, tarifas reducidas y exoneraciones)
CREATE TABLE negocio.excepcion_cobro_jugador (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_jugador UUID NOT NULL REFERENCES negocio.jugador(id) ON DELETE RESTRICT,
    tipo_excepcion VARCHAR(30) NOT NULL 
        CHECK (tipo_excepcion IN ('tarifa_reducida', 'exoneracion')),
    monto_mensual_usd NUMERIC(12,2) NULL CHECK (monto_mensual_usd >= 0),
    permite_pronto_pago BOOLEAN NOT NULL DEFAULT FALSE,
    monto_pronto_pago_usd NUMERIC(12,2) NULL CHECK (monto_pronto_pago_usd >= 0),
    vigente_desde DATE NOT NULL DEFAULT CURRENT_DATE,
    vigente_hasta DATE NULL,
    motivo TEXT NOT NULL,
    id_usuario_aprobador UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE RESTRICT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_excepcion_jugador_vigencia 
    ON negocio.excepcion_cobro_jugador (id_academia, id_jugador, vigente_desde, vigente_hasta);

-- 21. TABLA: obligacion (Cuentas por cobrar a los atletas)
CREATE TABLE negocio.obligacion (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_jugador UUID NOT NULL REFERENCES negocio.jugador(id) ON DELETE RESTRICT,
    concepto VARCHAR(30) NOT NULL DEFAULT 'mensualidad' 
        CHECK (concepto IN ('mensualidad', 'inscripcion', 'uniforme', 'torneo', 'otro')),
    descripcion VARCHAR(150) NULL,
    periodo_inicio DATE NULL,
    periodo_fin DATE NULL,
    fecha_vencimiento DATE NOT NULL,
    id_politica_cobranza UUID NULL REFERENCES negocio.politica_cobranza(id) ON DELETE RESTRICT,
    id_excepcion_cobro UUID NULL REFERENCES negocio.excepcion_cobro_jugador(id) ON DELETE SET NULL,
    monto_ordinario_usd NUMERIC(12,2) NOT NULL CHECK (monto_ordinario_usd >= 0),
    monto_pronto_pago_usd NUMERIC(12,2) NULL CHECK (monto_pronto_pago_usd >= 0),
    fecha_limite_pronto_pago TIMESTAMPTZ NULL,
    estado_pronto_pago VARCHAR(20) NOT NULL DEFAULT 'no_aplica' 
        CHECK (estado_pronto_pago IN ('disponible', 'conseguido', 'vencido', 'no_aplica')),
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' 
        CHECK (estado IN ('pendiente', 'parcial', 'pagada', 'vencida', 'exonerada')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uq_obligacion_mensualidad_periodo 
    ON negocio.obligacion (id_academia, id_jugador, concepto, periodo_inicio) 
    WHERE concepto = 'mensualidad';

CREATE INDEX idx_obligacion_cobranza 
    ON negocio.obligacion (id_academia, id_jugador, estado, fecha_vencimiento);

-- 22. TABLA: ajuste_obligacion (Descuentos y ajustes contables de pasivo)
CREATE TABLE negocio.ajuste_obligacion (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_obligacion UUID NOT NULL REFERENCES negocio.obligacion(id) ON DELETE RESTRICT,
    tipo_ajuste VARCHAR(30) NOT NULL 
        CHECK (tipo_ajuste IN ('descuento_pronto_pago', 'descuento_manual', 'ajuste_exoneracion', 'correccion', 'reversion')),
    monto_usd NUMERIC(12,2) NOT NULL CHECK (monto_usd > 0),
    motivo TEXT NOT NULL,
    id_usuario_aprobador UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE RESTRICT,
    id_ajuste_revertido UUID NULL REFERENCES negocio.ajuste_obligacion(id) ON DELETE SET NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ajuste_obligacion 
    ON negocio.ajuste_obligacion (id_obligacion, tipo_ajuste);

-- 23. TABLA: pago (Ingresos de dinero real en caja / cuentas bancarias)
CREATE TABLE negocio.pago (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_representante UUID NOT NULL REFERENCES negocio.representante(id) ON DELETE RESTRICT,
    monto_recibido NUMERIC(18,2) NOT NULL CHECK (monto_recibido > 0),
    moneda_recibida CHAR(3) NOT NULL CHECK (moneda_recibida IN ('USD', 'VES')),
    equivalente_usd NUMERIC(12,2) NOT NULL CHECK (equivalente_usd > 0),
    id_tasa_cambio UUID NULL REFERENCES negocio.tasa_cambio(id) ON DELETE RESTRICT,
    valor_tasa_aplicada NUMERIC(18,8) NULL,
    metodo_pago VARCHAR(30) NOT NULL 
        CHECK (metodo_pago IN ('pago_movil', 'transferencia_bancaria', 'efectivo_usd', 'efectivo_ves', 'zelle')),
    referencia VARCHAR(100) NULL,
    comprobante_url TEXT NULL,
    fecha_recepcion TIMESTAMPTZ NOT NULL,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario_registro UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE RESTRICT,
    estado VARCHAR(20) NOT NULL DEFAULT 'confirmado' 
        CHECK (estado IN ('confirmado', 'revertido')),
    clave_idempotencia VARCHAR(100) NOT NULL UNIQUE,
    fecha_reversion TIMESTAMPTZ NULL,
    id_usuario_reversion UUID NULL REFERENCES seguridad.usuario(id) ON DELETE SET NULL,
    motivo_reversion TEXT NULL,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pago_representante 
    ON negocio.pago (id_academia, id_representante, fecha_recepcion DESC);

CREATE INDEX idx_pago_caja_diaria 
    ON negocio.pago (id_academia, fecha_registro, metodo_pago, estado);

-- 24. TABLA: imputacion_pago (Distribución de dinero real hacia deudas)
CREATE TABLE negocio.imputacion_pago (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_pago UUID NOT NULL REFERENCES negocio.pago(id) ON DELETE RESTRICT,
    id_obligacion UUID NOT NULL REFERENCES negocio.obligacion(id) ON DELETE RESTRICT,
    monto_imputado_usd NUMERIC(12,2) NOT NULL CHECK (monto_imputado_usd > 0),
    estado VARCHAR(20) NOT NULL DEFAULT 'aplicada' 
        CHECK (estado IN ('aplicada', 'revertida')),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pago_obligacion_activa UNIQUE (id_pago, id_obligacion)
);

CREATE INDEX idx_imputacion_obligacion 
    ON negocio.imputacion_pago (id_obligacion, estado);

-- 25. TABLA: movimiento_saldo_favor (Libro mayor contable para excedentes y vueltos)
CREATE TABLE negocio.movimiento_saldo_favor (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    id_representante UUID NOT NULL REFERENCES negocio.representante(id) ON DELETE RESTRICT,
    tipo_movimiento VARCHAR(30) NOT NULL 
        CHECK (tipo_movimiento IN ('ingreso_excedente', 'consumo_obligacion', 'reversion_ingreso', 'reversion_consumo')),
    monto_usd NUMERIC(12,2) NOT NULL CHECK (monto_usd > 0),
    id_pago_origen UUID NULL REFERENCES negocio.pago(id) ON DELETE RESTRICT,
    id_obligacion_destino UUID NULL REFERENCES negocio.obligacion(id) ON DELETE RESTRICT,
    descripcion TEXT NOT NULL,
    id_usuario_registro UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE RESTRICT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_saldo_favor_representante 
    ON negocio.movimiento_saldo_favor (id_academia, id_representante, creado_en DESC);

-- 26. TABLA: gasto (Egresos operativos de la administración de la academia)
CREATE TABLE negocio.gasto (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_academia UUID NOT NULL REFERENCES seguridad.academia(id) ON DELETE RESTRICT,
    categoria VARCHAR(30) NOT NULL 
        CHECK (categoria IN ('material_deportivo', 'nomina_entrenadores', 'logistica', 'mantenimiento', 'otro')),
    concepto VARCHAR(150) NOT NULL,
    monto_original NUMERIC(18,2) NOT NULL CHECK (monto_original > 0),
    moneda CHAR(3) NOT NULL CHECK (moneda IN ('USD', 'VES')),
    equivalente_usd NUMERIC(12,2) NOT NULL CHECK (equivalente_usd > 0),
    id_tasa_cambio UUID NULL REFERENCES negocio.tasa_cambio(id) ON DELETE RESTRICT,
    valor_tasa_aplicada NUMERIC(18,8) NULL,
    metodo_pago VARCHAR(30) NOT NULL 
        CHECK (metodo_pago IN ('pago_movil', 'transferencia_bancaria', 'efectivo_usd', 'efectivo_ves', 'zelle')),
    referencia VARCHAR(100) NULL,
    beneficiario VARCHAR(150) NULL,
    comprobante_url TEXT NULL,
    fecha_gasto DATE NOT NULL DEFAULT CURRENT_DATE,
    id_usuario_registro UUID NOT NULL REFERENCES seguridad.usuario(id) ON DELETE RESTRICT,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' 
        CHECK (estado IN ('activo', 'anulado')),
    fecha_anulacion TIMESTAMPTZ NULL,
    id_usuario_anulacion UUID NULL REFERENCES seguridad.usuario(id) ON DELETE SET NULL,
    motivo_anulacion TEXT NULL,
    clave_idempotencia VARCHAR(100) NOT NULL UNIQUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_gasto_academia_fecha 
    ON negocio.gasto (id_academia, fecha_gasto DESC, estado);

-- ============================================================================
-- TRIGGERS DE ACTUALIZACIÓN AUTOMÁTICA (actualizado_en)
-- ============================================================================

CREATE TRIGGER trg_academia_actualizado 
    BEFORE UPDATE ON seguridad.academia 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_usuario_actualizado 
    BEFORE UPDATE ON seguridad.usuario 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_categoria_actualizado 
    BEFORE UPDATE ON negocio.categoria 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_equipo_actualizado 
    BEFORE UPDATE ON negocio.equipo 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_representante_actualizado 
    BEFORE UPDATE ON negocio.representante 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_jugador_actualizado 
    BEFORE UPDATE ON negocio.jugador 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_ficha_medica_actualizado 
    BEFORE UPDATE ON negocio.ficha_medica 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_obligacion_actualizado 
    BEFORE UPDATE ON negocio.obligacion 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_politica_cobranza_actualizado 
    BEFORE UPDATE ON negocio.politica_cobranza 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

CREATE TRIGGER trg_gasto_actualizado 
    BEFORE UPDATE ON negocio.gasto 
    FOR EACH ROW EXECUTE FUNCTION seguridad.actualizar_timestamp();

-- ============================================================================
-- VISTA CONTABLE DE SALDOS Y AMORTIZACIONES
-- ============================================================================

CREATE OR REPLACE VIEW negocio.v_estado_obligacion AS
SELECT 
    o.id AS id_obligacion,
    o.id_academia,
    o.id_jugador,
    o.concepto,
    o.periodo_inicio,
    o.fecha_vencimiento,
    o.monto_ordinario_usd,
    o.monto_pronto_pago_usd,
    o.fecha_limite_pronto_pago,
    o.estado AS estado_actual,
    COALESCE(SUM(i.monto_imputado_usd), 0.00) AS total_pagado_usd,
    COALESCE(SUM(a.monto_usd), 0.00) AS total_ajustes_usd,
    GREATEST(
        0.00,
        o.monto_ordinario_usd - COALESCE(SUM(i.monto_imputado_usd), 0.00) - COALESCE(SUM(a.monto_usd), 0.00)
    ) AS saldo_pendiente_usd
FROM negocio.obligacion o
LEFT JOIN negocio.imputacion_pago i 
    ON i.id_obligacion = o.id AND i.estado = 'aplicada'
LEFT JOIN negocio.ajuste_obligacion a 
    ON a.id_obligacion = o.id
GROUP BY o.id;

COMMIT;
