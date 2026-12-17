import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';

const MESES_LARGOS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function pad2(numero) {
  return String(numero).padStart(2, '0');
}

function construirIso(anio, mesIndice, dia) {
  return `${anio}-${pad2(mesIndice + 1)}-${pad2(dia)}`;
}

function parsearIso(fechaIso) {
  const texto = String(fechaIso || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return null;
  }
  const [anioStr, mesStr, diaStr] = texto.split('-');
  const anio = Number(anioStr);
  const mes = Number(mesStr) - 1;
  const dia = Number(diaStr);
  const fecha = new Date(Date.UTC(anio, mes, dia));
  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() !== mes ||
    fecha.getUTCDate() !== dia
  ) {
    return null;
  }
  return { anio, mes, dia, iso: texto };
}

function obtenerHoyIso() {
  const ahora = new Date();
  return construirIso(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
}

function formatearLegible(fechaIso) {
  const parsed = parsearIso(fechaIso);
  if (!parsed) {
    return '';
  }
  return `${pad2(parsed.dia)} ${MESES_CORTOS[parsed.mes]} ${parsed.anio}`;
}

function diasEnMes(anio, mesIndice) {
  return new Date(Date.UTC(anio, mesIndice + 1, 0)).getUTCDate();
}

function primerDiaSemanaLunes(anio, mesIndice) {
  const diaDomingoCero = new Date(Date.UTC(anio, mesIndice, 1)).getUTCDay();
  return (diaDomingoCero + 6) % 7;
}

export function DatePicker({
  etiqueta,
  valor = '',
  onSeleccionar,
  placeholder = 'Seleccionar fecha',
  regla,
  error,
  deshabilitado = false,
  opcional = false,
  tituloModal,
  fechaMinima,
  fechaMaxima,
  fechaSugerida,
  style,
}) {
  const { colors, esOscuro } = useTheme();
  const insets = useSafeAreaInsets();

  const hoyIso = useMemo(() => obtenerHoyIso(), []);
  const minParsed = useMemo(() => parsearIso(fechaMinima), [fechaMinima]);
  const maxParsed = useMemo(() => parsearIso(fechaMaxima), [fechaMaxima]);
  const valorParsed = useMemo(() => parsearIso(valor), [valor]);

  const [abierto, setAbierto] = useState(false);
  const [vistaSelector, setVistaSelector] = useState('dias');
  const [anioVista, setAnioVista] = useState(() => new Date().getFullYear());
  const [mesVista, setMesVista] = useState(() => new Date().getMonth());

  const tieneError = Boolean(error);
  const textoVisible = valorParsed ? formatearLegible(valorParsed.iso) : '';

  const estaFueraDeRango = (iso) => {
    if (minParsed && iso < minParsed.iso) {
      return true;
    }
    if (maxParsed && iso > maxParsed.iso) {
      return true;
    }
    return false;
  };

  const mesCompletamenteFueraDeRango = (anio, mesIndice) => {
    const inicioMes = construirIso(anio, mesIndice, 1);
    const finMes = construirIso(anio, mesIndice, diasEnMes(anio, mesIndice));
    if (minParsed && finMes < minParsed.iso) {
      return true;
    }
    if (maxParsed && inicioMes > maxParsed.iso) {
      return true;
    }
    return false;
  };

  const abrirCalendario = () => {
    if (deshabilitado) {
      return;
    }

    const base =
      valorParsed ||
      parsearIso(fechaSugerida) ||
      minParsed ||
      parsearIso(hoyIso);

    let anioInicial = base ? base.anio : new Date().getFullYear();
    let mesInicial = base ? base.mes : new Date().getMonth();

    if (minParsed && mesCompletamenteFueraDeRango(anioInicial, mesInicial)) {
      anioInicial = minParsed.anio;
      mesInicial = minParsed.mes;
    } else if (maxParsed && mesCompletamenteFueraDeRango(anioInicial, mesInicial)) {
      anioInicial = maxParsed.anio;
      mesInicial = maxParsed.mes;
    }

    setAnioVista(anioInicial);
    setMesVista(mesInicial);
    setVistaSelector('dias');
    setAbierto(true);
  };

  const irMesAnterior = () => {
    const nuevoMes = mesVista === 0 ? 11 : mesVista - 1;
    const nuevoAnio = mesVista === 0 ? anioVista - 1 : anioVista;
    if (mesCompletamenteFueraDeRango(nuevoAnio, nuevoMes)) {
      return;
    }
    setAnioVista(nuevoAnio);
    setMesVista(nuevoMes);
  };

  const irMesSiguiente = () => {
    const nuevoMes = mesVista === 11 ? 0 : mesVista + 1;
    const nuevoAnio = mesVista === 11 ? anioVista + 1 : anioVista;
    if (mesCompletamenteFueraDeRango(nuevoAnio, nuevoMes)) {
      return;
    }
    setAnioVista(nuevoAnio);
    setMesVista(nuevoMes);
  };

  const puedeMesAnterior = !mesCompletamenteFueraDeRango(
    mesVista === 0 ? anioVista - 1 : anioVista,
    mesVista === 0 ? 11 : mesVista - 1
  );

  const puedeMesSiguiente = !mesCompletamenteFueraDeRango(
    mesVista === 11 ? anioVista + 1 : anioVista,
    mesVista === 11 ? 0 : mesVista + 1
  );

  const aniosDisponibles = useMemo(() => {
    const anioActual = new Date().getFullYear();
    const anioMin = minParsed ? minParsed.anio : anioActual - 80;
    const anioMax = maxParsed ? maxParsed.anio : Math.max(anioActual + 10, anioMin + 10);

    const lista = [];
    for (let a = anioMin; a <= anioMax; a += 1) {
      lista.push(a);
    }
    return anioMax <= anioActual ? lista.reverse() : lista;
  }, [minParsed, maxParsed]);

  const celdasDias = useMemo(() => {
    const desplazamiento = primerDiaSemanaLunes(anioVista, mesVista);
    const totalDias = diasEnMes(anioVista, mesVista);
    const celdas = [];

    for (let i = 0; i < desplazamiento; i += 1) {
      celdas.push({ tipo: 'vacio', clave: `vacio-ini-${i}` });
    }

    for (let dia = 1; dia <= totalDias; dia += 1) {
      const iso = construirIso(anioVista, mesVista, dia);
      celdas.push({
        tipo: 'dia',
        clave: iso,
        dia,
        iso,
        deshabilitado: estaFueraDeRango(iso),
        esHoy: iso === hoyIso,
        seleccionado: valorParsed?.iso === iso,
      });
    }

    const resto = celdas.length % 7;
    if (resto !== 0) {
      for (let i = 0; i < 7 - resto; i += 1) {
        celdas.push({ tipo: 'vacio', clave: `vacio-fin-${i}` });
      }
    }

    return celdas;
  }, [anioVista, mesVista, minParsed, maxParsed, hoyIso, valorParsed?.iso]);

  const hoyPermitido = !estaFueraDeRango(hoyIso);
  const fondoDiaSeleccionado = esOscuro ? colors.brandAccent : colors.brandInteractive;
  const textoDiaSeleccionado = esOscuro ? colors.textOnAccent : colors.textOnPrimary;

  const seleccionarFecha = (iso) => {
    onSeleccionar?.(iso);
    setAbierto(false);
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
          onPress={abrirCalendario}
          disabled={deshabilitado}
          accessibilityRole="button"
          accessibilityLabel={etiqueta || placeholder}
          style={styles.areaPrincipal}
        >
          <Calendar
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
            accessibilityLabel="Quitar fecha"
            style={styles.botonIconoDerecha}
          >
            <X size={16} strokeWidth={2} color={colors.textMuted} />
          </Pressable>
        ) : (
          <Pressable
            onPress={abrirCalendario}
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
            accessibilityLabel="Cerrar calendario"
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
                  {tituloModal || etiqueta || 'Seleccionar fecha'}
                </Text>
                {valorParsed ? (
                  <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                    Seleccionada: {formatearLegible(valorParsed.iso)}
                  </Text>
                ) : null}
              </View>

              <Pressable
                onPress={() => setAbierto(false)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Cerrar calendario"
                style={styles.botonCerrar}
              >
                <X size={20} strokeWidth={1.75} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.barraMes}>
              <Pressable
                onPress={irMesAnterior}
                disabled={!puedeMesAnterior || vistaSelector !== 'dias'}
                accessibilityRole="button"
                accessibilityLabel="Mes anterior"
                style={[
                  styles.botonFlecha,
                  {
                    backgroundColor: colors.bgSubtle,
                    borderColor: colors.borderSubtle,
                    opacity: !puedeMesAnterior || vistaSelector !== 'dias' ? 0.35 : 1,
                  },
                ]}
              >
                <ChevronLeft size={18} strokeWidth={2} color={colors.textPrimary} />
              </Pressable>

              <Pressable
                onPress={() =>
                  setVistaSelector((prev) => (prev === 'dias' ? 'mesAnio' : 'dias'))
                }
                accessibilityRole="button"
                accessibilityLabel="Cambiar mes y año"
                style={({ pressed }) => [
                  styles.pildoraMesAnio,
                  {
                    backgroundColor:
                      vistaSelector === 'mesAnio' ? colors.brandPrimarySoft : colors.bgSubtle,
                    borderColor:
                      vistaSelector === 'mesAnio' ? colors.brandInteractive : colors.borderSubtle,
                  },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text
                  style={[
                    TYPOGRAPHY.cardTitle,
                    TABULAR_NUMS,
                    {
                      color:
                        vistaSelector === 'mesAnio'
                          ? colors.brandInteractive
                          : colors.textPrimary,
                    },
                  ]}
                >
                  {MESES_LARGOS[mesVista]} {anioVista}
                </Text>
                <ChevronDown
                  size={16}
                  strokeWidth={2}
                  color={
                    vistaSelector === 'mesAnio' ? colors.brandInteractive : colors.textSecondary
                  }
                />
              </Pressable>

              <Pressable
                onPress={irMesSiguiente}
                disabled={!puedeMesSiguiente || vistaSelector !== 'dias'}
                accessibilityRole="button"
                accessibilityLabel="Mes siguiente"
                style={[
                  styles.botonFlecha,
                  {
                    backgroundColor: colors.bgSubtle,
                    borderColor: colors.borderSubtle,
                    opacity: !puedeMesSiguiente || vistaSelector !== 'dias' ? 0.35 : 1,
                  },
                ]}
              >
                <ChevronRight size={18} strokeWidth={2} color={colors.textPrimary} />
              </Pressable>
            </View>

            {vistaSelector === 'dias' ? (
              <View style={styles.cuerpoCalendario}>
                <View style={styles.filaSemana}>
                  {DIAS_SEMANA.map((dia) => (
                    <View key={dia} style={styles.celdaSemana}>
                      <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>{dia}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.grillaDias}>
                  {celdasDias.map((celda) => {
                    if (celda.tipo === 'vacio') {
                      return <View key={celda.clave} style={styles.celdaDia} />;
                    }

                    return (
                      <View key={celda.clave} style={styles.celdaDia}>
                        <Pressable
                          onPress={() => seleccionarFecha(celda.iso)}
                          disabled={celda.deshabilitado}
                          accessibilityRole="button"
                          accessibilityLabel={formatearLegible(celda.iso)}
                          accessibilityState={{
                            selected: celda.seleccionado,
                            disabled: celda.deshabilitado,
                          }}
                          style={({ pressed }) => [
                            styles.botonDia,
                            celda.esHoy &&
                              !celda.seleccionado && {
                                backgroundColor: colors.brandPrimarySoft,
                                borderWidth: 1.5,
                                borderColor: colors.brandInteractive,
                              },
                            celda.seleccionado && {
                              backgroundColor: fondoDiaSeleccionado,
                            },
                            pressed &&
                              !celda.seleccionado &&
                              !celda.deshabilitado && {
                                backgroundColor: colors.bgSubtle,
                              },
                            celda.deshabilitado && styles.diaDeshabilitado,
                          ]}
                        >
                          <Text
                            style={[
                              TYPOGRAPHY.bodyMedium,
                              TABULAR_NUMS,
                              {
                                color: celda.seleccionado
                                  ? textoDiaSeleccionado
                                  : celda.esHoy
                                    ? colors.brandInteractive
                                    : celda.deshabilitado
                                      ? colors.textMuted
                                      : colors.textPrimary,
                              },
                            ]}
                          >
                            {celda.dia}
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              <View style={styles.cuerpoMesAnio}>
                <Text style={[TYPOGRAPHY.label, { color: colors.textSecondary }]}>Año</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.listaAnios}
                >
                  {aniosDisponibles.map((anio) => {
                    const activo = anio === anioVista;
                    return (
                      <Pressable
                        key={anio}
                        onPress={() => {
                          setAnioVista(anio);
                          if (mesCompletamenteFueraDeRango(anio, mesVista)) {
                            const primerMesValido = MESES_CORTOS.findIndex(
                              (_, idx) => !mesCompletamenteFueraDeRango(anio, idx)
                            );
                            if (primerMesValido >= 0) {
                              setMesVista(primerMesValido);
                            }
                          }
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: activo }}
                        style={[
                          styles.pildoraAnio,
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
                          {anio}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Text
                  style={[
                    TYPOGRAPHY.label,
                    styles.etiquetaMeses,
                    { color: colors.textSecondary },
                  ]}
                >
                  Mes
                </Text>
                <View style={styles.grillaMeses}>
                  {MESES_CORTOS.map((nombreMes, idx) => {
                    const fuera = mesCompletamenteFueraDeRango(anioVista, idx);
                    const activo = idx === mesVista;
                    return (
                      <Pressable
                        key={nombreMes}
                        disabled={fuera}
                        onPress={() => {
                          setMesVista(idx);
                          setVistaSelector('dias');
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: activo, disabled: fuera }}
                        style={[
                          styles.celdaMes,
                          {
                            backgroundColor: activo ? colors.brandPrimarySoft : colors.bgSurface,
                            borderColor: activo ? colors.brandInteractive : colors.borderSubtle,
                            opacity: fuera ? 0.35 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            TYPOGRAPHY.bodyMedium,
                            {
                              color: activo ? colors.brandInteractive : colors.textPrimary,
                            },
                          ]}
                        >
                          {nombreMes}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            <View style={[styles.pieModal, { borderTopColor: colors.borderSubtle }]}>
              {opcional && valorParsed ? (
                <Button
                  titulo="Quitar fecha"
                  variante="secundario"
                  onPress={() => seleccionarFecha('')}
                  style={styles.botonPie}
                />
              ) : (
                <Button
                  titulo="Cerrar"
                  variante="secundario"
                  onPress={() => setAbierto(false)}
                  style={styles.botonPie}
                />
              )}

              {hoyPermitido ? (
                <Button
                  titulo="Hoy"
                  variante="primario"
                  onPress={() => seleccionarFecha(hoyIso)}
                  style={styles.botonPie}
                />
              ) : null}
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
  barraMes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  botonFlecha: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pildoraMesAnio: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
  },
  cuerpoCalendario: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.base,
  },
  filaSemana: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  celdaSemana: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  grillaDias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  celdaDia: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  botonDia: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diaDeshabilitado: {
    opacity: 0.28,
  },
  cuerpoMesAnio: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.base,
  },
  listaAnios: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  pildoraAnio: {
    minHeight: 40,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiquetaMeses: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  grillaMeses: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  celdaMes: {
    width: '31%',
    minHeight: 44,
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
