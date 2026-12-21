import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Edit3, FileText, Trash2, Users } from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { FormModal } from '../../../shared/components/FormModal';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { calcularEdadCumplida } from '../../atletas/validators/atletaValidator';
import {
  useRepresentanteDetalle,
  useRepresentantesDeJugador,
} from '../hooks/useRepresentantes';
import {
  ETIQUETA_PARENTESCO,
  OPCIONES_PARENTESCO,
  validarFormularioVinculo,
} from '../validators/representanteValidator';

const FORM_INICIAL = {
  idJugador: '',
  parentesco: 'madre',
  esContactoPrincipal: true,
};

const FILTROS_SELECTOR_ATLETA = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'M', etiqueta: 'Masculino' },
  { valor: 'F', etiqueta: 'Femenino' },
  { valor: 'sin_cedula', etiqueta: 'Sin cédula' },
];

export function VinculosFamiliaresModal({
  visible,
  representante = null,
  guardando = false,
  desvinculando = false,
  onVincular,
  onActualizarVinculo,
  onDesvincular,
  onVerEstadoCuenta,
  onCerrar,
}) {
  const { colors } = useTheme();
  const { vinculos, atletasDisponibles, cargando, error, recargar } = useRepresentanteDetalle(
    representante?.id,
    visible
  );

  const [valores, setValores] = useState(FORM_INICIAL);
  const [vinculoEditando, setVinculoEditando] = useState(null);
  const [tocado, setTocado] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [confirmarQuitar, setConfirmarQuitar] = useState(null);

  const idJugadorObjetivo = vinculoEditando ? vinculoEditando.id_jugador : valores.idJugador;
  const {
    representantesDelJugador,
    cargando: verificandoParentesco,
  } = useRepresentantesDeJugador(idJugadorObjetivo, visible);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setValores(FORM_INICIAL);
    setVinculoEditando(null);
    setTocado({});
    setErrorGeneral('');
    setConfirmarQuitar(null);
  }, [visible, representante?.id]);

  const idsVinculados = useMemo(
    () => new Set(vinculos.map((v) => v.id_jugador)),
    [vinculos]
  );

  const opcionesAtletas = useMemo(() => {
    return atletasDisponibles
      .filter((atleta) => !idsVinculados.has(atleta.id))
      .map((atleta) => {
        const edad = calcularEdadCumplida(atleta.fecha_nacimiento);
        const anioNac = String(atleta.fecha_nacimiento || '').slice(0, 4);
        const tieneCedula = Boolean(atleta.tipo_cedula && atleta.cedula);
        const doc = tieneCedula ? `${atleta.tipo_cedula}-${atleta.cedula}` : 'Sin cédula';
        const generoTxt = atleta.genero === 'F' ? 'Femenino' : 'Masculino';
        const detalle = [
          edad !== null ? `${edad} años (${anioNac})` : '',
          doc,
          generoTxt,
        ]
          .filter(Boolean)
          .join(', ');

        return {
          valor: atleta.id,
          etiqueta: `${atleta.nombre} ${atleta.apellido}`,
          descripcion: detalle,
          textoBusqueda: [
            atleta.nombre,
            atleta.apellido,
            atleta.cedula || '',
            doc,
            anioNac,
            generoTxt,
          ].join(' '),
          meta: {
            genero: atleta.genero,
            tieneCedula,
          },
        };
      });
  }, [atletasDisponibles, idsVinculados]);

  const plazasOcupadas = useMemo(() => {
    const ocupadas = { madre: null, padre: null };
    if (!idJugadorObjetivo) {
      return ocupadas;
    }

    for (const rep of representantesDelJugador) {
      if (rep.id_representante === representante?.id) {
        continue;
      }
      if (rep.parentesco === 'madre' && !ocupadas.madre) {
        ocupadas.madre = `${rep.nombre || ''} ${rep.apellido || ''}`.trim();
      } else if (rep.parentesco === 'padre' && !ocupadas.padre) {
        ocupadas.padre = `${rep.nombre || ''} ${rep.apellido || ''}`.trim();
      }
    }
    return ocupadas;
  }, [idJugadorObjetivo, representantesDelJugador, representante?.id]);

  const opcionesParentescoDinamicas = useMemo(
    () =>
      OPCIONES_PARENTESCO.map((opcion) => {
        if (opcion.valor === 'madre' && plazasOcupadas.madre) {
          return {
            ...opcion,
            descripcion: `Plaza ocupada por ${plazasOcupadas.madre}`,
          };
        }
        if (opcion.valor === 'padre' && plazasOcupadas.padre) {
          return {
            ...opcion,
            descripcion: `Plaza ocupada por ${plazasOcupadas.padre}`,
          };
        }
        return opcion;
      }),
    [plazasOcupadas]
  );

  const errorPlazaOcupada = useMemo(() => {
    if (!idJugadorObjetivo) {
      return '';
    }
    if (valores.parentesco === 'madre' && plazasOcupadas.madre) {
      return `Este atleta ya tiene una madre vinculada (${plazasOcupadas.madre}). Desvincúlala primero.`;
    }
    if (valores.parentesco === 'padre' && plazasOcupadas.padre) {
      return `Este atleta ya tiene un padre vinculado (${plazasOcupadas.padre}). Desvincúlalo primero.`;
    }
    return '';
  }, [idJugadorObjetivo, valores.parentesco, plazasOcupadas]);

  const modoEdicionVinculo = Boolean(vinculoEditando);
  const validacion = useMemo(
    () => validarFormularioVinculo(valores, { modoEdicion: modoEdicionVinculo }),
    [valores, modoEdicionVinculo]
  );

  const sinAtletasParaVincular = !modoEdicionVinculo && opcionesAtletas.length === 0;
  const puedeGuardar =
    !cargando &&
    !error &&
    !verificandoParentesco &&
    !sinAtletasParaVincular &&
    !errorPlazaOcupada &&
    validacion.esValido &&
    !guardando &&
    !desvinculando;

  const iniciarEdicionVinculo = (vinculo) => {
    setVinculoEditando(vinculo);
    setValores({
      idJugador: vinculo.id_jugador,
      parentesco: vinculo.parentesco || 'otro',
      esContactoPrincipal: Boolean(vinculo.es_contacto_principal),
    });
    setTocado({});
    setErrorGeneral('');
  };

  const cancelarEdicionVinculo = () => {
    setVinculoEditando(null);
    setValores(FORM_INICIAL);
    setTocado({});
    setErrorGeneral('');
  };

  const manejarGuardar = async () => {
    setTocado({ idJugador: true, parentesco: true });
    if (!puedeGuardar || !representante?.id) {
      return;
    }

    try {
      setErrorGeneral('');
      if (modoEdicionVinculo) {
        await onActualizarVinculo({
          idJugador: vinculoEditando.id_jugador,
          idRepresentante: representante.id,
          payload: {
            parentesco: valores.parentesco,
            es_contacto_principal: Boolean(valores.esContactoPrincipal),
          },
        });
        cancelarEdicionVinculo();
      } else {
        await onVincular({
          idJugador: valores.idJugador,
          payload: {
            id_representante: representante.id,
            parentesco: valores.parentesco,
            es_contacto_principal: Boolean(valores.esContactoPrincipal),
          },
        });
        setValores((prev) => ({ ...prev, idJugador: '' }));
        setTocado({});
      }
    } catch (err) {
      setErrorGeneral(
        err?.mensaje || err?.message || 'No se pudo guardar el vínculo familiar.'
      );
    }
  };

  const confirmarDesvinculacion = async () => {
    if (!confirmarQuitar || !representante?.id) {
      return;
    }

    try {
      setErrorGeneral('');
      await onDesvincular({
        idJugador: confirmarQuitar.id_jugador,
        idRepresentante: representante.id,
      });
      if (vinculoEditando?.id_jugador === confirmarQuitar.id_jugador) {
        cancelarEdicionVinculo();
      }
      setConfirmarQuitar(null);
    } catch (err) {
      setConfirmarQuitar(null);
      setErrorGeneral(
        err?.mensaje || err?.message || 'No se pudo desvincular al atleta.'
      );
    }
  };

  const nombreRepresentante = representante
    ? `${representante.nombre} ${representante.apellido}`
    : 'Representante';
  const docRepresentante = representante
    ? `${representante.tipo_cedula}-${representante.cedula}`
    : '';

  return (
    <>
      <FormModal
        visible={visible}
        titulo="Grupo familiar"
        subtitulo={docRepresentante ? `${nombreRepresentante} (${docRepresentante})` : nombreRepresentante}
        errorGeneral={errorGeneral}
        textoGuardar={modoEdicionVinculo ? 'Actualizar vínculo' : 'Vincular atleta'}
        textoCancelar="Cerrar"
        guardando={guardando}
        puedeGuardar={puedeGuardar}
        onGuardar={manejarGuardar}
        onCerrar={onCerrar}
      >
        {cargando ? (
          <StateView estado="loading" compacto titulo="Cargando vínculos familiares..." />
        ) : error ? (
          <StateView
            estado="error"
            compacto
            titulo="No se pudieron cargar los vínculos"
            mensaje={error?.mensaje || error?.message || 'Verifica tu conexión e intenta de nuevo.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        ) : (
          <>
            <View style={styles.seccion}>
              <Text style={[TYPOGRAPHY.label, { color: colors.textSecondary }]}>
                Atletas vinculados ({vinculos.length})
              </Text>

              {vinculos.length === 0 ? (
                <View
                  style={[
                    styles.cajaVacia,
                    {
                      backgroundColor: colors.bgSubtle,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <Users size={18} strokeWidth={1.75} color={colors.textMuted} />
                  <Text style={[TYPOGRAPHY.caption, styles.textoVacio, { color: colors.textSecondary }]}>
                    Aún no tiene atletas vinculados. Selecciona uno abajo para crear el vínculo.
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.listaVinculos,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  {vinculos.map((vinculo, indice) => {
                    const edad = calcularEdadCumplida(vinculo.fecha_nacimiento);
                    const parentescoTxt =
                      ETIQUETA_PARENTESCO[vinculo.parentesco] || vinculo.parentesco;
                    const esEditado = vinculoEditando?.id_jugador === vinculo.id_jugador;

                    return (
                      <React.Fragment key={vinculo.id_vinculo || vinculo.id_jugador}>
                        <View
                          style={[
                            styles.filaVinculo,
                            esEditado && { backgroundColor: colors.brandPrimarySoft },
                          ]}
                        >
                          <View style={styles.infoVinculo}>
                            <Text
                              style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}
                              numberOfLines={1}
                            >
                              {vinculo.nombre} {vinculo.apellido}
                            </Text>
                            <View style={styles.metaVinculo}>
                              <Text
                                style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
                                numberOfLines={1}
                              >
                                {parentescoTxt}
                                {edad !== null ? `, ${edad} años` : ''}
                              </Text>
                              {vinculo.es_contacto_principal ? (
                                <Badge etiqueta="Principal" variante="marca" />
                              ) : null}
                            </View>
                          </View>

                          <View style={styles.accionesFila}>
                            <Pressable
                              onPress={() => iniciarEdicionVinculo(vinculo)}
                              disabled={guardando || desvinculando}
                              hitSlop={6}
                              accessibilityRole="button"
                              accessibilityLabel={`Editar vínculo de ${vinculo.nombre}`}
                              style={[
                                styles.botonIcono,
                                {
                                  backgroundColor: colors.bgSubtle,
                                  borderColor: colors.borderSubtle,
                                },
                              ]}
                            >
                              <Edit3 size={16} strokeWidth={1.75} color={colors.brandInteractive} />
                            </Pressable>

                            <Pressable
                              onPress={() => setConfirmarQuitar(vinculo)}
                              disabled={guardando || desvinculando}
                              hitSlop={6}
                              accessibilityRole="button"
                              accessibilityLabel={`Desvincular a ${vinculo.nombre}`}
                              style={[
                                styles.botonIcono,
                                {
                                  backgroundColor: colors.dangerBg,
                                  borderColor: colors.dangerBorder,
                                },
                              ]}
                            >
                              <Trash2 size={16} strokeWidth={1.75} color={colors.danger} />
                            </Pressable>
                          </View>
                        </View>
                        {indice < vinculos.length - 1 ? (
                          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                </View>
              )}
            </View>

            {typeof onVerEstadoCuenta === 'function' && representante?.id ? (
              <Button
                titulo="Ver estado de cuenta (PDF)"
                variante="secundario"
                onPress={() => onVerEstadoCuenta(representante.id)}
                iconoIzquierdo={
                  <FileText size={16} strokeWidth={1.75} color={colors.brandInteractive} />
                }
              />
            ) : null}

            <View style={[styles.separadorSeccion, { backgroundColor: colors.borderSubtle }]} />

            <View style={styles.seccion}>
              <View style={styles.filaTituloSeccion}>
                <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                  {modoEdicionVinculo
                    ? `Editar vínculo: ${vinculoEditando.nombre}`
                    : 'Vincular nuevo atleta'}
                </Text>
                {modoEdicionVinculo ? (
                  <Pressable onPress={cancelarEdicionVinculo} hitSlop={8}>
                    <Text style={[TYPOGRAPHY.caption, { color: colors.brandInteractive }]}>
                      Cancelar edición
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {!modoEdicionVinculo ? (
                <Select
                  etiqueta="Atleta"
                  valor={valores.idJugador}
                  opciones={opcionesAtletas}
                  buscable
                  placeholderBusqueda="Buscar por nombre, cédula o año (ej. 2015)"
                  filtrosModal={FILTROS_SELECTOR_ATLETA}
                  filtrarPorChip={(opcion, chip) => {
                    if (chip === 'todos') {
                      return true;
                    }
                    if (chip === 'sin_cedula') {
                      return !opcion?.meta?.tieneCedula;
                    }
                    return opcion?.meta?.genero === chip;
                  }}
                  textoSinResultados="Ningún atleta coincide con la búsqueda o filtro."
                  placeholder={
                    atletasDisponibles.length === 0
                      ? 'No hay atletas inscritos todavía'
                      : opcionesAtletas.length === 0
                        ? 'Todos los atletas ya están vinculados'
                        : 'Seleccionar atleta'
                  }
                  onSeleccionar={(idJugador) => {
                    setValores((prev) => ({ ...prev, idJugador }));
                    setTocado((prev) => ({ ...prev, idJugador: true }));
                  }}
                  error={tocado.idJugador ? validacion.errores.idJugador : ''}
                  regla={
                    sinAtletasParaVincular
                      ? 'Inscribe más atletas en el módulo de Atletas para agregarlos aquí.'
                      : 'Busca por nombre, cédula o año de nacimiento. Admite varios hermanos.'
                  }
                  tituloModal="Seleccionar atleta"
                  deshabilitado={guardando || sinAtletasParaVincular}
                />
              ) : null}

              <Select
                etiqueta="Parentesco"
                valor={valores.parentesco}
                opciones={opcionesParentescoDinamicas}
                onSeleccionar={(parentesco) => {
                  setValores((prev) => ({ ...prev, parentesco }));
                  setTocado((prev) => ({ ...prev, parentesco: true }));
                }}
                regla={
                  verificandoParentesco && idJugadorObjetivo
                    ? 'Verificando vínculos actuales del atleta...'
                    : 'Solo se admite una madre y un padre por atleta.'
                }
                error={
                  errorPlazaOcupada || (tocado.parentesco ? validacion.errores.parentesco : '')
                }
                tituloModal="Seleccionar parentesco"
                deshabilitado={guardando || sinAtletasParaVincular}
              />

              <ToggleCheck
                etiqueta="Contacto principal del atleta"
                descripcion="Si lo activas, reemplazará al contacto principal actual de este atleta."
                valor={valores.esContactoPrincipal}
                onCambiar={(valor) =>
                  setValores((prev) => ({ ...prev, esContactoPrincipal: valor }))
                }
                deshabilitado={guardando || sinAtletasParaVincular}
              />
            </View>
          </>
        )}
      </FormModal>

      <ConfirmBottomSheet
        visible={Boolean(confirmarQuitar)}
        titulo="Desvincular atleta"
        mensaje={`¿Deseas eliminar el vínculo familiar entre ${nombreRepresentante} y ${confirmarQuitar?.nombre} ${confirmarQuitar?.apellido}?`}
        textoConfirmar="Desvincular"
        varianteConfirmar="peligro"
        cargando={desvinculando}
        onConfirmar={confirmarDesvinculacion}
        onCerrar={() => setConfirmarQuitar(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  seccion: {
    gap: SPACING.md,
  },
  cajaVacia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  textoVacio: {
    flex: 1,
  },
  listaVinculos: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  filaVinculo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  infoVinculo: {
    flex: 1,
    gap: 4,
  },
  metaVinculo: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  accionesFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  botonIcono: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divisor: {
    height: 1,
  },
  separadorSeccion: {
    height: 1,
  },
  filaTituloSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
});
