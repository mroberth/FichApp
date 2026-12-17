-- Parche de vista contable negocio.v_estado_obligacion
-- Corrige:
--   1. Producto cartesiano al cruzar imputacion_pago y ajuste_obligacion simultáneamente.
--   2. Resta de ajustes compensatorios con tipo_ajuste = 'reversion'.
--   3. Descuento de créditos aplicados desde el libro mayor negocio.movimiento_saldo_favor
--      (consumo_obligacion menos reversion_consumo), expuesto en total_saldo_favor_usd.
-- No altera ninguna tabla ni columna existente.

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
    COALESCE(imp.total_pagado_usd, 0.00) AS total_pagado_usd,
    COALESCE(aju.total_ajustes_usd, 0.00) AS total_ajustes_usd,
    GREATEST(
        0.00,
        o.monto_ordinario_usd
        - COALESCE(imp.total_pagado_usd, 0.00)
        - COALESCE(sf.total_saldo_favor_usd, 0.00)
        - COALESCE(aju.total_ajustes_usd, 0.00)
    ) AS saldo_pendiente_usd,
    COALESCE(sf.total_saldo_favor_usd, 0.00) AS total_saldo_favor_usd
FROM negocio.obligacion o
LEFT JOIN (
    SELECT
        id_obligacion,
        SUM(monto_imputado_usd) AS total_pagado_usd
    FROM negocio.imputacion_pago
    WHERE estado = 'aplicada'
    GROUP BY id_obligacion
) imp ON imp.id_obligacion = o.id
LEFT JOIN (
    SELECT
        id_obligacion,
        SUM(
            CASE
                WHEN tipo_ajuste = 'reversion' THEN -monto_usd
                ELSE monto_usd
            END
        ) AS total_ajustes_usd
    FROM negocio.ajuste_obligacion
    GROUP BY id_obligacion
) aju ON aju.id_obligacion = o.id
LEFT JOIN (
    SELECT
        id_obligacion_destino AS id_obligacion,
        SUM(
            CASE
                WHEN tipo_movimiento = 'consumo_obligacion' THEN monto_usd
                WHEN tipo_movimiento = 'reversion_consumo' THEN -monto_usd
                ELSE 0.00
            END
        ) AS total_saldo_favor_usd
    FROM negocio.movimiento_saldo_favor
    WHERE id_obligacion_destino IS NOT NULL
      AND tipo_movimiento IN ('consumo_obligacion', 'reversion_consumo')
    GROUP BY id_obligacion_destino
) sf ON sf.id_obligacion = o.id;
