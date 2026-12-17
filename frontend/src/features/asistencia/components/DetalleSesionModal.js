import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '../../../shared/components/Badge';
import { FormModal } from '../../../shared/components/FormModal';
import { StateView } from '../../../shared/components/StateView';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';

const BADGE_ESTADO = {
  asistio: { etiqueta: 'Presente', variante: 'exito' },
  no_asistio: { etiqueta: 'Falta', variante: 'peligro' },
  justificado: { etiqueta: 'Justificado', variante: 'advertencia' },
};

export function DetalleSesionModal({
  visible,
  sesion,
  registros = [],
  cargando = false,
  error = null,
  onCerrar,
}) {
  const { colors } = useTheme();

  const titulo = sesion?.equipo_nombre || 'Detalle de sesión';
  const subtitulo = [
    sesion?.fecha || '',
    sesion?.hora_inicio ? String(sesion.hora_inicio).slice(0, 5) : null,
    sesion?.lugar || null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <FormModal
      visible={visible}
      titulo={titulo}
      subtitulo={subtitulo || 'Pase de lista registrado'}
      textoCancelar="Cerrar"
      textoGuardar="Listo"
      onGuardar={onCerrar}
      onCerrar={onCerrar}
    >
      {cargando ? (
        <StateView estado="loading" compacto titulo="Cargando registros..." />
      ) : error ? (
        <StateView
          estado="error"
          compacto
          titulo="No se pudo cargar el detalle"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
        />
      ) : (
        <View style={styles.contenedor}>
          {sesion?.observaciones ? (
            <View
              style={[
                styles.cajaObs,
                {
                  backgroundColor: colors.bgSubtle,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                {sesion.observaciones}
              </Text>
            </View>
          ) : null}

          {registros.length === 0 ? (
            <StateView
              estado="empty"
              compacto
              titulo="Sin registros de atletas"
              mensaje="Esta sesión no tiene marcas individuales almacenadas."
            />
          ) : (
            <View
              style={[
                styles.lista,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              {registros.map((reg, idx) => {
                const badge = BADGE_ESTADO[reg.estado_asistencia] || {
                  etiqueta: reg.estado_asistencia,
                  variante: 'neutro',
                };
                const nombre = `${reg.apellido || ''}, ${reg.nombre || ''}`.replace(
                  /^,\s*|,\s*$/g,
                  ''
                );

                return (
                  <React.Fragment key={reg.id || `${reg.id_jugador}-${idx}`}>
                    <View style={styles.fila}>
                      <View style={styles.infoAtleta}>
                        <Text
                          style={[TYPOGRAPHY.bodyMedium, { color: colors.textPrimary }]}
                          numberOfLines={1}
                        >
                          {reg.dorsal ? `#${reg.dorsal} ` : ''}
                          {nombre || 'Atleta'}
                        </Text>
                        {reg.observaciones ? (
                          <Text
                            style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
                            numberOfLines={2}
                          >
                            {reg.observaciones}
                          </Text>
                        ) : null}
                      </View>
                      <Badge etiqueta={badge.etiqueta} variante={badge.variante} />
                    </View>
                    {idx < registros.length - 1 ? (
                      <View
                        style={[styles.divisor, { backgroundColor: colors.borderSubtle }]}
                      />
                    ) : null}
                  </React.Fragment>
                );
              })}
            </View>
          )}

          {sesion?.creador_nombre ? (
            <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
              Registrado por: {sesion.creador_nombre} {sesion.creador_apellido || ''}
            </Text>
          ) : null}
        </View>
      )}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: SPACING.md,
  },
  cajaObs: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  lista: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  infoAtleta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  divisor: {
    height: 1,
    marginHorizontal: SPACING.md,
  },
});
