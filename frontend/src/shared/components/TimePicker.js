import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, Clock, X } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';

const HORAS = Array.from({ length: 24 }, (_, idx) => idx);
const MINUTOS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const ATAJOS_HORA = ['07:00', '08:00', '15:00', '16:00', '16:30', '17:00', '18:00'];

function pad2(numero) {
  return String(numero).padStart(2, '0');
}

function parsearHora(valor) {
  const texto = String(valor || '').trim();
  const match = texto.match(/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  if (!match) {
    return null;
  }
  return {
    hora: Number(match[1]),
    minuto: Number(match[2]),
    texto24: `${match[1]}:${match[2]}`,
  };
}

function formatear12h(hora, minuto) {
  const periodo = hora >= 12 ? 'p. m.' : 'a. m.';
  const hora12 = hora % 12 === 0 ? 12 : hora % 12;
  return `${pad2(hora12)}:${pad2(minuto)} ${periodo}`;
}

function obtenerHoraActualRedondeada() {
  const ahora = new Date();
  const hora = ahora.getHours();
  const minuto = Math.floor(ahora.getMinutes() / 5) * 5;
  return { hora, minuto, texto24: `${pad2(hora)}:${pad2(minuto)}` };
}

export function TimePicker({
  etiqueta,
  valor = '',
  onSeleccionar,
  placeholder = 'Seleccionar hora',
  regla,
  error,
  deshabilitado = false,
  opcional = false,
  tituloModal,
  style,
}) {
  const { colors, esOscuro } = useTheme();
  const insets = useSafeAreaInsets();

  const valorParsed = useMemo(() => parsearHora(valor), [valor]);
  const [abierto, setAbierto] = useState(false);
  const [horaTemp, setHoraTemp] = useState(16);
  const [minutoTemp, setMinutoTemp] = useState(0);

  const tieneError = Boolean(error);
  const textoVisible = valorParsed
    ? `${formatear12h(valorParsed.hora, valorParsed.minuto)} (${valorParsed.texto24})`
    : '';

  const fondoActivo = esOscuro ? colors.brandAccent : colors.brandInteractive;
  const textoActivo = esOscuro ? colors.textOnAccent : colors.textOnPrimary;

  const abrirSelector = () => {
    if (deshabilitado) {
      return;
    }
    if (valorParsed) {
      setHoraTemp(valorParsed.hora);
      setMinutoTemp(valorParsed.minuto);
    } else {
      const actual = obtenerHoraActualRedondeada();
      setHoraTemp(actual.hora);
      setMinutoTemp(actual.minuto);
    }
    setAbierto(true);
  };

  const confirmar = () => {
    onSeleccionar?.(`${pad2(horaTemp)}:${pad2(minutoTemp)}`);
    setAbierto(false);
  };

  const seleccionarAtajo = (texto24) => {
    const parsed = parsearHora(texto24);
    if (!parsed) {
      return;
    }
    setHoraTemp(parsed.hora);
    setMinutoTemp(parsed.minuto);
  };

  const aplicarAhora = () => {
    const actual = obtenerHoraActualRedondeada();
    setHoraTemp(actual.hora);
    setMinutoTemp(actual.minuto);
  };

  return (
    <View style={[styles.contenedor, style]}>
      {etiqueta ? (
        <Text style={[TYPOGRAPHY.label, styles.etiqueta, { color: colors.textSecondary }]}>
          {etiqueta}
        </Text>
      ) : null}

      <View
        style={[
          styles.disparador,
          {
            backgroundColor: deshabilitado ? colors.bgSubtle : colors.bgSurface,
            borderColor: tieneError ? colors.borderError : colors.borderStrong,
            borderWidth: tieneError ? 1.5 : 1,
          },
        ]}
      >
        <Pressable
          onPress={abrirSelector}
          disabled={deshabilitado}
          accessibilityRole="button"
          accessibilityLabel={etiqueta || placeholder}
          style={styles.areaPrincipal}
        >
          <Clock
            size={18}
            strokeWidth={1.75}
            color={valorParsed ? colors.brandInteractive : colors.textMuted}
          />
          <Text
            numberOfLines={1}
            style={[
              TYPOGRAPHY.body,
              TABULAR_NUMS,
              styles.textoValor,
              {
                color: textoVisible
                  ? deshabilitado
                    ? colors.textMuted
                    : colors.textPrimary
                  : colors.textMuted,
              },
            ]}
          >
            {textoVisible || placeholder}
          </Text>
        </Pressable>

        {opcional && valorParsed && !deshabilitado ? (
          <Pressable
            onPress={() => onSeleccionar?.('')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Quitar hora"
            style={styles.botonIconoDerecha}
          >
            <X size={16} strokeWidth={2} color={colors.textMuted} />
          </Pressable>
        ) : (
          <Pressable
            onPress={abrirSelector}
            disabled={deshabilitado}
            style={styles.botonIconoDerecha}
          >
            <ChevronDown size={18} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {tieneError ? (
        <Text style={[TYPOGRAPHY.caption, styles.ayuda, { color: colors.danger }]}>{error}</Text>
      ) : regla ? (
        <Text style={[TYPOGRAPHY.caption, styles.ayuda, { color: colors.textMuted }]}>{regla}</Text>
      ) : null}

      <Modal
        visible={abierto}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setAbierto(false)}
      >
        <View style={[styles.fondo, { backgroundColor: colors.overlay }]}>
          <Pressable
            style={styles.areaCierre}
            onPress={() => setAbierto(false)}
            accessibilityLabel="Cerrar selector de hora"
          />

          <View
            style={[
              styles.hoja,
              SHADOWS.floating,
              {
                backgroundColor: colors.bgElevated,
                paddingBottom: Math.max(insets.bottom, SPACING.base) + SPACING.md,
              },
            ]}
          >
            <View style={[styles.indicador, { backgroundColor: colors.borderStrong }]} />

            <View style={[styles.cabeceraModal, { borderBottomColor: colors.borderSubtle }]}>
              <View style={styles.bloqueTituloModal}>
                <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]}>
                  {tituloModal || etiqueta || 'Seleccionar hora'}
                </Text>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                  {formatear12h(horaTemp, minutoTemp)} ({pad2(horaTemp)}:{pad2(minutoTemp)})
                </Text>
              </View>

              <Pressable
                onPress={() => setAbierto(false)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Cerrar selector de hora"
                style={styles.botonCerrar}
              >
                <X size={20} strokeWidth={1.75} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.cuerpo}>
              <View style={styles.bloqueSeccion}>
                <View style={styles.filaCabeceraSeccion}>
                  <Text style={[TYPOGRAPHY.label, { color: colors.textSecondary }]}>
                    Horarios frecuentes
                  </Text>
                  <Pressable onPress={aplicarAhora} hitSlop={6} accessibilityRole="button">
                    <Text style={[TYPOGRAPHY.caption, { color: colors.brandInteractive }]}>
                      Hora actual
                    </Text>
                  </Pressable>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.listaHorizontal}
                >
                  {ATAJOS_HORA.map((atajo) => {
                    const activo = `${pad2(horaTemp)}:${pad2(minutoTemp)}` === atajo;
                    return (
                      <Pressable
                        key={atajo}
                        onPress={() => seleccionarAtajo(atajo)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: activo }}
                        style={[
                          styles.pildora,
                          {
                            backgroundColor: activo ? colors.brandPrimarySoft : colors.bgSubtle,
                            borderColor: activo ? colors.brandInteractive : colors.borderSubtle,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            TYPOGRAPHY.label,
                            TABULAR_NUMS,
                            {
                              color: activo ? colors.brandInteractive : colors.textPrimary,
                            },
                          ]}
                        >
                          {atajo}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.bloqueSeccion}>
                <Text style={[TYPOGRAPHY.label, { color: colors.textSecondary }]}>Hora (24h)</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.listaHorizontal}
                >
                  {HORAS.map((h) => {
                    const activo = h === horaTemp;
                    return (
                      <Pressable
                        key={h}
                        onPress={() => setHoraTemp(h)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: activo }}
                        style={[
                          styles.celdaNumero,
                          {
                            backgroundColor: activo ? fondoActivo : colors.bgSurface,
                            borderColor: activo ? fondoActivo : colors.borderSubtle,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            TYPOGRAPHY.bodyMedium,
                            TABULAR_NUMS,
                            {
                              color: activo ? textoActivo : colors.textPrimary,
                            },
                          ]}
                        >
                          {pad2(h)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.bloqueSeccion}>
                <Text style={[TYPOGRAPHY.label, { color: colors.textSecondary }]}>Minutos</Text>
                <View style={styles.grillaMinutos}>
                  {MINUTOS.map((m) => {
                    const activo = m === minutoTemp;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setMinutoTemp(m)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: activo }}
                        style={[
                          styles.celdaMinuto,
                          {
                            backgroundColor: activo ? fondoActivo : colors.bgSurface,
                            borderColor: activo ? fondoActivo : colors.borderSubtle,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            TYPOGRAPHY.bodyMedium,
                            TABULAR_NUMS,
                            {
                              color: activo ? textoActivo : colors.textPrimary,
                            },
                          ]}
                        >
                          :{pad2(m)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={[styles.pieModal, { borderTopColor: colors.borderSubtle }]}>
              {opcional && valorParsed ? (
                <Button
                  titulo="Quitar hora"
                  variante="secundario"
                  onPress={() => {
                    onSeleccionar?.('');
                    setAbierto(false);
                  }}
                  style={styles.botonPie}
                />
              ) : (
                <Button
                  titulo="Cancelar"
                  variante="secundario"
                  onPress={() => setAbierto(false)}
                  style={styles.botonPie}
                />
              )}
              <Button
                titulo="Confirmar hora"
                variante="primario"
                onPress={confirmar}
                style={styles.botonPie}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    width: '100%',
  },
  etiqueta: {
    marginBottom: SPACING.xs + 2,
  },
  disparador: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
  },
  areaPrincipal: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  textoValor: {
    flex: 1,
  },
  botonIconoDerecha: {
    minWidth: 40,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayuda: {
    marginTop: SPACING.xs,
  },
  fondo: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  areaCierre: {
    flex: 1,
  },
  hoja: {
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    overflow: 'hidden',
  },
  indicador: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  cabeceraModal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.md,
  },
  bloqueTituloModal: {
    flex: 1,
    gap: 2,
  },
  botonCerrar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuerpo: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.base,
    gap: SPACING.base,
  },
  bloqueSeccion: {
    gap: SPACING.xs + 2,
  },
  filaCabeceraSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listaHorizontal: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  pildora: {
    minHeight: 38,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  celdaNumero: {
    width: 48,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grillaMinutos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  celdaMinuto: {
    width: '22.8%',
    minHeight: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieModal: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  botonPie: {
    flex: 1,
  },
});
