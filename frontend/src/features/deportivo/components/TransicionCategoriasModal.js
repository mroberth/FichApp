import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Archive, ArrowRight, Check, TrendingUp } from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { FormModal } from '../../../shared/components/FormModal';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { ETIQUETA_MODALIDAD_CORTA, obtenerAnioActual } from '../validators/estructuraValidator';

export function TransicionCategoriasModal({
  visible,
  desfasadas = [],
  procesando = false,
  onEjecutar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const [modo, setModo] = useState('promover');
  const [errorGeneral, setErrorGeneral] = useState('');

  const anioActual = obtenerAnioActual();

  useEffect(() => {
    if (!visible) {
      return;
    }
    setModo('promover');
    setErrorGeneral('');
  }, [visible]);

  const manejarConfirmar = async () => {
    if (!desfasadas.length || procesando) {
      return;
    }

    setErrorGeneral('');
    try {
      await onEjecutar({ modo, desfasadas });
    } catch (err) {
      setErrorGeneral(
        err?.mensaje ||
          err?.message ||
          'No se pudieron actualizar todas las categorías. Revisa los duplicados e intenta de nuevo.'
      );
    }
  };

  const opciones = [
    {
      id: 'promover',
      titulo: 'Subir de categoría (promoción)',
      descripcion: `Renombra cada categoría para el ciclo ${anioActual} manteniendo el mismo año base y todos sus equipos intactos.`,
      Icono: TrendingUp,
    },
    {
      id: 'archivar_crear',
      titulo: `Archivar y crear nuevas de ${anioActual}`,
      descripcion: `Guarda la anterior como histórica (ej. 2015 Sub-12, inactiva) y crea la nueva activa de ${anioActual}.`,
      Icono: Archive,
    },
  ];

  return (
    <FormModal
      visible={visible}
      titulo={`Actualización anual ${anioActual}`}
      subtitulo={`${desfasadas.length} ${desfasadas.length === 1 ? 'categoría tiene' : 'categorías tienen'} un año base de un ciclo anterior.`}
      errorGeneral={errorGeneral}
      textoGuardar={
        modo === 'promover' ? 'Promover categorías' : `Archivar y crear (${anioActual})`
      }
      guardando={procesando}
      puedeGuardar={desfasadas.length > 0}
      onGuardar={manejarConfirmar}
      onCerrar={onCerrar}
    >
      <View style={styles.bloqueOpciones}>
        {opciones.map((opcion) => {
          const seleccionada = modo === opcion.id;
          const Icono = opcion.Icono;
          return (
            <Pressable
              key={opcion.id}
              onPress={() => {
                setModo(opcion.id);
                setErrorGeneral('');
              }}
              disabled={procesando}
              accessibilityRole="radio"
              accessibilityState={{ selected: seleccionada }}
              style={[
                styles.tarjetaOpcion,
                {
                  backgroundColor: seleccionada ? colors.brandPrimarySoft : colors.bgSurface,
                  borderColor: seleccionada ? colors.brandInteractive : colors.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.iconoOpcion,
                  {
                    backgroundColor: seleccionada ? colors.bgSurface : colors.bgSubtle,
                  },
                ]}
              >
                <Icono
                  size={18}
                  strokeWidth={1.75}
                  color={seleccionada ? colors.brandInteractive : colors.textSecondary}
                />
              </View>
              <View style={styles.textosOpcion}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  {opcion.titulo}
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  {opcion.descripcion}
                </Text>
              </View>
              <View
                style={[
                  styles.radioCirculo,
                  {
                    backgroundColor: seleccionada ? colors.brandInteractive : 'transparent',
                    borderColor: seleccionada ? colors.brandInteractive : colors.borderStrong,
                  },
                ]}
              >
                {seleccionada ? (
                  <Check size={13} strokeWidth={2.5} color={colors.textOnPrimary} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.bloqueVistaPrevia}>
        <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
          Vista previa de cambios
        </Text>

        <View
          style={[
            styles.listaCambios,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          {desfasadas.map((item, indice) => {
            const modalidadCorta =
              ETIQUETA_MODALIDAD_CORTA[item.categoria.modalidad] || item.categoria.modalidad;
            const antesTexto = `${item.categoria.nombre} (${item.anioBase})`;
            const nombreArchivo = `${item.anioBase} ${item.categoria.nombre}`.slice(0, 50);
            const despuesTexto =
              modo === 'promover'
                ? `${item.nombrePromovido} (${item.anioBase})`
                : `${nombreArchivo} (inactiva) + ${item.categoria.nombre} (${item.anioBaseNuevo})`;

            return (
              <View
                key={String(item.id)}
                style={[
                  styles.filaCambio,
                  indice > 0 && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
                ]}
              >
                <View style={styles.filaSuperiorCambio}>
                  <Text
                    style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}
                  >
                    {modalidadCorta}
                  </Text>
                  <Badge
                    etiqueta={modo === 'promover' ? 'Promover' : 'Archivar + crear'}
                    variante={modo === 'promover' ? 'marca' : 'advertencia'}
                  />
                </View>

                <View style={styles.filaFlecha}>
                  <Text
                    style={[
                      TYPOGRAPHY.bodyMedium,
                      TABULAR_NUMS,
                      { color: colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {antesTexto}
                  </Text>
                  <ArrowRight size={14} strokeWidth={2} color={colors.textMuted} />
                  <Text
                    style={[
                      TYPOGRAPHY.cardTitle,
                      TABULAR_NUMS,
                      styles.textoDestino,
                      { color: colors.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {despuesTexto}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </FormModal>
  );
}

const styles = StyleSheet.create({
  bloqueOpciones: {
    gap: SPACING.sm,
  },
  tarjetaOpcion: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  iconoOpcion: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosOpcion: {
    flex: 1,
    gap: 2,
  },
  radioCirculo: {
    width: 22,
    height: 22,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bloqueVistaPrevia: {
    gap: SPACING.sm,
  },
  listaCambios: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  filaCambio: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.xs,
  },
  filaSuperiorCambio: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  filaFlecha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  textoDestino: {
    flexShrink: 1,
  },
});
