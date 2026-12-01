// src/components/CalendarPickerModal.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../theme/tokens';
import { Button } from './Button';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const MESES_CORTOS = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function IconoFlecha({ direccion = 'izq', color = COLORS.brandPrimary }) {
  const rotacion = direccion === 'izq' ? '180deg' : '0deg';
  return (
    <Svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      style={{ transform: [{ rotate: rotacion }] }}
    >
      <Path
        d="M9 18L15 12L9 6"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function clampAnio(anio, min, max) {
  return Math.max(min, Math.min(max, anio));
}

export const CalendarPickerModal = ({
  visible,
  fechaSeleccionada, // 'YYYY-MM-DD' o null
  titulo = 'Seleccionar Fecha',
  onConfirmar,
  onCancelar,
  permitirLimpiar = false,
  anioMinimo = 1940,
  anioMaximo = new Date().getFullYear() + 5,
  fechaMinima = null,
  fechaMaxima = null,
  anioInicialDefecto = null,
}) => {
  const anioBasePorDefecto = anioInicialDefecto ?? clampAnio(new Date().getFullYear(), anioMinimo, anioMaximo);
  const fechaInicial = fechaSeleccionada
    ? new Date(fechaSeleccionada + 'T00:00:00')
    : new Date(anioBasePorDefecto, new Date().getMonth(), 1);

  const [anioActual, setAnioActual] = useState(clampAnio(fechaInicial.getFullYear(), anioMinimo, anioMaximo));
  const [mesActual, setMesActual] = useState(fechaInicial.getMonth());
  const [fechaTemp, setFechaTemp] = useState(fechaSeleccionada || '');
  const [modoVista, setModoVista] = useState('dias'); // 'dias' | 'meses' | 'anios'
  const [bloqueAnioInicio, setBloqueAnioInicio] = useState(
    Math.floor(clampAnio(fechaInicial.getFullYear(), anioMinimo, anioMaximo) / 12) * 12
  );

  useEffect(() => {
    if (visible) {
      const f = fechaSeleccionada
        ? new Date(fechaSeleccionada + 'T00:00:00')
        : new Date(anioBasePorDefecto, new Date().getMonth(), 1);
      const anioClamped = clampAnio(f.getFullYear(), anioMinimo, anioMaximo);
      setAnioActual(anioClamped);
      setMesActual(f.getMonth());
      setFechaTemp(fechaSeleccionada || '');
      setModoVista('dias');
      setBloqueAnioInicio(Math.floor(anioClamped / 12) * 12);
    }
  }, [visible, fechaSeleccionada, anioBasePorDefecto, anioMinimo, anioMaximo]);

  const abrirSelectorAnios = () => {
    setBloqueAnioInicio(Math.floor(anioActual / 12) * 12);
    setModoVista((prev) => (prev === 'anios' ? 'dias' : 'anios'));
  };

  const abrirSelectorMeses = () => {
    setModoVista((prev) => (prev === 'meses' ? 'dias' : 'meses'));
  };

  // Navegación con flechas según el modo activo
  const navegarAnterior = () => {
    if (modoVista === 'anios') {
      setBloqueAnioInicio((b) => Math.max(Math.floor(anioMinimo / 12) * 12, b - 12));
      return;
    }
    if (modoVista === 'meses') {
      setAnioActual((a) => Math.max(anioMinimo, a - 1));
      return;
    }
    if (mesActual === 0) {
      if (anioActual > anioMinimo) {
        setMesActual(11);
        setAnioActual((a) => a - 1);
      }
    } else {
      setMesActual((m) => m - 1);
    }
  };

  const navegarSiguiente = () => {
    if (modoVista === 'anios') {
      setBloqueAnioInicio((b) => Math.min(Math.floor(anioMaximo / 12) * 12, b + 12));
      return;
    }
    if (modoVista === 'meses') {
      setAnioActual((a) => Math.min(anioMaximo, a + 1));
      return;
    }
    if (mesActual === 11) {
      if (anioActual < anioMaximo) {
        setMesActual(0);
        setAnioActual((a) => a + 1);
      }
    } else {
      setMesActual((m) => m + 1);
    }
  };

  // Días en el mes
  const diasEnMes = new Date(anioActual, mesActual + 1, 0).getDate();
  const diaSemanaInicio = new Date(anioActual, mesActual, 1).getDay();
  const offsetInicio = diaSemanaInicio === 0 ? 6 : diaSemanaInicio - 1;

  const fechaFueraDeRango = (fechaIso) => {
    if (fechaMinima && fechaIso < fechaMinima) return true;
    if (fechaMaxima && fechaIso > fechaMaxima) return true;
    return false;
  };

  const seleccionarDia = (dia) => {
    const mesFormateado = String(mesActual + 1).padStart(2, '0');
    const diaFormateado = String(dia).padStart(2, '0');
    const fechaIso = `${anioActual}-${mesFormateado}-${diaFormateado}`;
    if (fechaFueraDeRango(fechaIso)) return;
    setFechaTemp(fechaIso);
  };

  const hoyStr = () => {
    const h = new Date();
    return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
  };

  const hoyDisponible = !fechaFueraDeRango(hoyStr());

  const seleccionarHoy = () => {
    if (!hoyDisponible) return;
    const h = new Date();
    setAnioActual(h.getFullYear());
    setMesActual(h.getMonth());
    setFechaTemp(hoyStr());
    setModoVista('dias');
  };

  const aniosDelBloque = Array.from({ length: 12 }, (_, i) => bloqueAnioInicio + i).filter(
    (a) => a >= anioMinimo && a <= anioMaximo
  );

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onCancelar}
    >
      <View style={styles.overlay}>
        <View style={styles.contenedor}>
          {/* Cabecera del selector */}
          <View style={styles.cabecera}>
            <Text style={styles.titulo}>{titulo}</Text>
            <Text style={styles.subtituloFecha}>
              {fechaTemp || 'Toca el año o mes para cambiar rápidamente'}
            </Text>
          </View>

          {/* Barra de control Mes y Año (táctiles) */}
          <View style={styles.controlMes}>
            <TouchableOpacity
              style={styles.botonNavMes}
              onPress={navegarAnterior}
              activeOpacity={0.7}
            >
              <IconoFlecha direccion="izq" />
            </TouchableOpacity>

            <View style={styles.textoMesAnio}>
              <TouchableOpacity
                style={[styles.pildoraSelector, modoVista === 'meses' && styles.pildoraSelectorActiva]}
                onPress={abrirSelectorMeses}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.nombreMes,
                    modoVista === 'meses' && styles.textoPildoraActiva,
                  ]}
                >
                  {MESES[mesActual]} ▾
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.pildoraSelector, modoVista === 'anios' && styles.pildoraSelectorActiva]}
                onPress={abrirSelectorAnios}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.numeroAnio,
                    modoVista === 'anios' && styles.textoPildoraActiva,
                  ]}
                >
                  {anioActual} ▾
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.botonNavMes}
              onPress={navegarSiguiente}
              activeOpacity={0.7}
            >
              <IconoFlecha direccion="der" />
            </TouchableOpacity>
          </View>

          {/* MODO AÑOS: Cuadrícula 3x4 con salto de 12 años */}
          {modoVista === 'anios' && (
            <View style={styles.cuadriculaOpciones}>
              {aniosDelBloque.map((anio) => {
                const activo = anio === anioActual;
                return (
                  <TouchableOpacity
                    key={anio}
                    style={[styles.celdaOpcion, activo && styles.celdaOpcionActiva]}
                    onPress={() => {
                      setAnioActual(anio);
                      setModoVista('dias');
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.textoOpcion, activo && styles.textoOpcionActiva]}>
                      {anio}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* MODO MESES: Cuadrícula 3x4 */}
          {modoVista === 'meses' && (
            <View style={styles.cuadriculaOpciones}>
              {MESES_CORTOS.map((nombreCorto, idx) => {
                const activo = idx === mesActual;
                return (
                  <TouchableOpacity
                    key={nombreCorto}
                    style={[styles.celdaOpcion, activo && styles.celdaOpcionActiva]}
                    onPress={() => {
                      setMesActual(idx);
                      setModoVista('dias');
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.textoOpcion, activo && styles.textoOpcionActiva]}>
                      {nombreCorto}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* MODO DÍAS */}
          {modoVista === 'dias' && (
            <>
              <View style={styles.filaDiasSemana}>
                {DIAS_SEMANA.map((d, index) => (
                  <View key={index} style={styles.columnaDiaSemana}>
                    <Text style={styles.textoDiaSemana}>{d}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.cuadriculaDias}>
                {Array.from({ length: offsetInicio }).map((_, i) => (
                  <View key={`vacio-${i}`} style={styles.celdaDia} />
                ))}

                {Array.from({ length: diasEnMes }).map((_, i) => {
                  const dia = i + 1;
                  const mesFormateado = String(mesActual + 1).padStart(2, '0');
                  const diaFormateado = String(dia).padStart(2, '0');
                  const fechaIso = `${anioActual}-${mesFormateado}-${diaFormateado}`;
                  const esSeleccionado = fechaTemp === fechaIso;
                  const esHoy = hoyStr() === fechaIso;
                  const deshabilitado = fechaFueraDeRango(fechaIso);

                  return (
                    <TouchableOpacity
                      key={`dia-${dia}`}
                      style={[
                        styles.celdaDia,
                        esSeleccionado && styles.celdaDiaSeleccionado,
                        esHoy && !esSeleccionado && styles.celdaDiaHoy,
                        deshabilitado && styles.celdaDiaDeshabilitada,
                      ]}
                      onPress={() => seleccionarDia(dia)}
                      disabled={deshabilitado}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.textoDia,
                          esSeleccionado && styles.textoDiaSeleccionado,
                          esHoy && !esSeleccionado && styles.textoDiaHoy,
                          deshabilitado && styles.textoDiaDeshabilitado,
                        ]}
                      >
                        {dia}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* Botones de acción inferior */}
          <View style={styles.filaAcciones}>
            {hoyDisponible ? (
              <TouchableOpacity
                style={styles.botonHoy}
                onPress={seleccionarHoy}
                activeOpacity={0.7}
              >
                <Text style={styles.textoBotonHoy}>Hoy</Text>
              </TouchableOpacity>
            ) : (
              <View />
            )}

            {permitirLimpiar && (
              <TouchableOpacity
                style={styles.botonLimpiar}
                onPress={() => setFechaTemp('')}
                activeOpacity={0.7}
              >
                <Text style={styles.textoBotonLimpiar}>Borrar</Text>
              </TouchableOpacity>
            )}

            <View style={styles.accionesConfirmar}>
              <Button
                titulo="Cancelar"
                onPress={onCancelar}
                variante="outline"
                style={styles.botonCancelar}
              />
              <Button
                titulo="Aceptar"
                onPress={() => onConfirmar(fechaTemp)}
                deshabilitado={!fechaTemp && !permitirLimpiar}
                style={styles.botonAceptar}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.base,
  },
  contenedor: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...SHADOWS.card,
  },
  cabecera: {
    marginBottom: SPACING.md,
  },
  titulo: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtituloFecha: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.brandPrimary,
    marginTop: 2,
  },
  controlMes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bgCanvas,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    marginBottom: SPACING.md,
  },
  botonNavMes: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoMesAnio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  pildoraSelector: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  pildoraSelectorActiva: {
    backgroundColor: COLORS.brandPrimary,
    borderColor: COLORS.brandPrimary,
  },
  nombreMes: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  numeroAnio: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.brandPrimary,
  },
  textoPildoraActiva: {
    color: COLORS.textOnPrimary,
  },
  cuadriculaOpciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  celdaOpcion: {
    width: '30%',
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bgCanvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  celdaOpcionActiva: {
    backgroundColor: COLORS.brandPrimary,
    borderColor: COLORS.brandPrimary,
  },
  textoOpcion: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  textoOpcionActiva: {
    color: COLORS.textOnPrimary,
  },
  filaDiasSemana: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  columnaDiaSemana: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  textoDiaSemana: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  cuadriculaDias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.md,
  },
  celdaDia: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.full,
    marginVertical: 2,
  },
  celdaDiaSeleccionado: {
    backgroundColor: COLORS.brandPrimary,
  },
  celdaDiaHoy: {
    borderWidth: 1.5,
    borderColor: COLORS.brandAccent,
  },
  celdaDiaDeshabilitada: {
    opacity: 0.3,
  },
  textoDia: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  textoDiaSeleccionado: {
    color: COLORS.textOnPrimary,
    fontWeight: '700',
  },
  textoDiaHoy: {
    color: COLORS.brandPrimary,
    fontWeight: '700',
  },
  textoDiaDeshabilitado: {
    color: COLORS.textMuted,
  },
  filaAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  botonHoy: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
  },
  textoBotonHoy: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brandPrimary,
  },
  botonLimpiar: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
  },
  textoBotonLimpiar: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
  },
  accionesConfirmar: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  botonCancelar: {
    paddingHorizontal: SPACING.md,
  },
  botonAceptar: {
    paddingHorizontal: SPACING.md,
  },
});
