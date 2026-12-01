// src/screens/RepresentantesScreen.js
import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme/tokens';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Toast } from '../components/Toast';
import { ConfirmBottomSheet } from '../components/ConfirmBottomSheet';
import { Select } from '../components/Select';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { MetricCard } from '../components/MetricCard';
import { DataCard } from '../components/DataCard';
import { Badge } from '../components/Badge';
import { StateView } from '../components/StateView';
import { FloatingActionButton } from '../components/FloatingActionButton';
import { FormModal } from '../components/FormModal';
import { ToggleCheck } from '../components/ToggleCheck';
import { useRepresentantes } from '../hooks/useRepresentantes';
import {
  sanitizarSoloTexto,
  sanitizarSoloNumeros,
  validarNombrePersona,
  validarCedula,
  validarCorreo,
  validarNumeroTelefonoVE,
  separarTelefonoVE,
} from '../utils/validators';

const OPCIONES_TIPO_CEDULA = [
  { valor: 'V', etiqueta: 'V — Venezolano', etiquetaCorta: 'V' },
  { valor: 'E', etiqueta: 'E — Extranjero', etiquetaCorta: 'E' },
  { valor: 'P', etiqueta: 'P — Pasaporte', etiquetaCorta: 'P' },
  { valor: 'J', etiqueta: 'J — Jurídico', etiquetaCorta: 'J' },
];

const PREFIJOS_REPRESENTANTE_VE = ['0412', '0414', '0424', '0416', '0426'];

const OPCIONES_PREFIJO_TELEFONO = PREFIJOS_REPRESENTANTE_VE.map((pref) => ({
  valor: pref,
  etiqueta: `${pref} — ${
    pref === '0412' ? 'Digitel' : pref === '0414' || pref === '0424' ? 'Movistar' : 'Movilnet'
  }`,
  etiquetaCorta: pref,
}));

const OPCIONES_PARENTESCO = [
  { valor: 'padre', etiqueta: 'Padre', etiquetaCorta: 'Padre' },
  { valor: 'madre', etiqueta: 'Madre', etiquetaCorta: 'Madre' },
  { valor: 'tutor_legal', etiqueta: 'Tutor Legal', etiquetaCorta: 'Tutor Legal' },
  { valor: 'abuelo', etiqueta: 'Abuelo', etiquetaCorta: 'Abuelo' },
  { valor: 'abuela', etiqueta: 'Abuela', etiquetaCorta: 'Abuela' },
  { valor: 'tio', etiqueta: 'Tío', etiquetaCorta: 'Tío' },
  { valor: 'tia', etiqueta: 'Tía', etiquetaCorta: 'Tía' },
  { valor: 'otro', etiqueta: 'Otro', etiquetaCorta: 'Otro' },
];

const ETIQUETA_PARENTESCO = {
  padre: 'Padre',
  madre: 'Madre',
  tutor_legal: 'Tutor Legal',
  abuelo: 'Abuelo',
  abuela: 'Abuela',
  tio: 'Tío',
  tia: 'Tía',
  otro: 'Otro',
};

const FILTROS_ESTADO = [
  { id: 'activo', etiqueta: 'Activos' },
  { id: 'inactivo', etiqueta: 'Inactivos' },
  { id: 'todos', etiqueta: 'Todos' },
];

export const RepresentantesScreen = React.memo(({ onVolver, onCerrarSesion }) => {
  const {
    representantes,
    total,
    cargando,
    refrescando,
    guardando,
    cargandoDetalle,
    error,
    filtroEstado,
    setFiltroEstado,
    busqueda,
    setBusqueda,
    limpiarError,
    cargarRepresentantes,
    refrescar,
    obtenerDetalle,
    listarAtletasDisponibles,
    verificarDisponibilidad,
    crearRepresentante,
    actualizarRepresentante,
    cambiarEstado,
    vincularAtleta,
    actualizarVinculoAtleta,
    desvincularAtleta,
  } = useRepresentantes();

  // Toast
  const [toast, setToast] = useState({ visible: false, mensaje: '', tipo: 'info' });
  const mostrarToast = (mensaje, tipo = 'info') => {
    setToast({ visible: true, mensaje, tipo });
  };
  const ocultarToast = () => {
    setToast((prev) => ({ ...prev, visible: false }));
  };

  // Modal Representante (Crear / Editar)
  const [modalRepVisible, setModalRepVisible] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [repSeleccionado, setRepSeleccionado] = useState(null);

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [tipoCedula, setTipoCedula] = useState('V');
  const [cedula, setCedula] = useState('');
  const [prefijoTelefono, setPrefijoTelefono] = useState('0414');
  const [numeroTelefono, setNumeroTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [direccion, setDireccion] = useState('');

  const [errorNombre, setErrorNombre] = useState(null);
  const [errorApellido, setErrorApellido] = useState(null);
  const [errorCedula, setErrorCedula] = useState(null);
  const [errorTelefono, setErrorTelefono] = useState(null);
  const [errorCorreo, setErrorCorreo] = useState(null);
  const [verificandoCedula, setVerificandoCedula] = useState(false);
  const [verificandoTelefono, setVerificandoTelefono] = useState(false);
  const [verificandoCorreo, setVerificandoCorreo] = useState(false);
  const [representanteExistente, setRepresentanteExistente] = useState(null);
  const timerDebounceCedula = useRef(null);
  const timerDebounceTelefono = useRef(null);
  const timerDebounceCorreo = useRef(null);

  // Modal Gestor de Vínculos Familiares N:M
  const [modalVinculosVisible, setModalVinculosVisible] = useState(false);
  const [repVinculos, setRepVinculos] = useState(null);
  const [atletasDisponibles, setAtletasDisponibles] = useState([]);
  const [idJugadorSeleccionado, setIdJugadorSeleccionado] = useState('');
  const [parentescoNuevo, setParentescoNuevo] = useState('madre');
  const [esPrincipalNuevo, setEsPrincipalNuevo] = useState(false);

  // Edición de vínculo existente
  const [vinculoEditando, setVinculoEditando] = useState(null);
  const [parentescoEdit, setParentescoEdit] = useState('padre');
  const [esPrincipalEdit, setEsPrincipalEdit] = useState(false);

  // ConfirmBottomSheet
  const [confirmacion, setConfirmacion] = useState({
    visible: false,
    titulo: '',
    mensaje: '',
    textoConfirmar: 'Confirmar',
    esDestructivo: false,
    onConfirmar: null,
  });

  const metricas = useMemo(() => {
    const conAtletas = representantes.filter((r) => (r.total_jugadores || 0) > 0).length;
    return {
      totalRegistros: total || representantes.length,
      conAtletas,
    };
  }, [representantes, total]);

  // ========== VALIDACIONES EN TIEMPO REAL ==========

  const ejecutarVerificacionCedula = (tipo, num, excluirId = null) => {
    if (timerDebounceCedula.current) {
      clearTimeout(timerDebounceCedula.current);
    }

    const resCed = validarCedula(num);
    if (!resCed.valido) {
      setRepresentanteExistente(null);
      setVerificandoCedula(false);
      return;
    }

    setVerificandoCedula(true);
    timerDebounceCedula.current = setTimeout(async () => {
      const resp = await verificarDisponibilidad({
        tipoCedula: tipo,
        cedula: num.trim(),
        excluirId,
      });
      setVerificandoCedula(false);
      if (resp && resp.cedula_disponible === false) {
        if (resp.existe && resp.representante) {
          setRepresentanteExistente(resp.representante);
          setErrorCedula('Esta cédula ya pertenece a un representante en la academia.');
        } else {
          setRepresentanteExistente(null);
          setErrorCedula(resp.mensaje || 'Esta cédula ya se encuentra registrada en la academia.');
        }
      } else {
        setRepresentanteExistente(null);
        setErrorCedula(null);
      }
    }, 400);
  };

  const ejecutarVerificacionTelefono = (prefijo, num, excluirId = null) => {
    if (timerDebounceTelefono.current) {
      clearTimeout(timerDebounceTelefono.current);
    }

    if (num.length !== 7 || !validarNumeroTelefonoVE(num).valido) {
      setVerificandoTelefono(false);
      return;
    }

    setVerificandoTelefono(true);
    timerDebounceTelefono.current = setTimeout(async () => {
      const resp = await verificarDisponibilidad({
        telefono: `${prefijo}${num}`,
        excluirId,
      });
      setVerificandoTelefono(false);
      if (resp && resp.telefono_disponible === false) {
        setErrorTelefono(resp.mensaje || 'Este teléfono ya se encuentra registrado en la academia.');
      } else {
        setErrorTelefono(null);
      }
    }, 400);
  };

  const ejecutarVerificacionCorreo = (textoCorreo, excluirId = null) => {
    if (timerDebounceCorreo.current) {
      clearTimeout(timerDebounceCorreo.current);
    }

    const limpio = textoCorreo.trim().toLowerCase();
    if (limpio === '' || !validarCorreo(limpio).valido) {
      setVerificandoCorreo(false);
      return;
    }

    setVerificandoCorreo(true);
    timerDebounceCorreo.current = setTimeout(async () => {
      const resp = await verificarDisponibilidad({
        correo: limpio,
        excluirId,
      });
      setVerificandoCorreo(false);
      if (resp && resp.correo_disponible === false) {
        setErrorCorreo(resp.mensaje || 'Este correo ya se encuentra registrado en la academia.');
      } else {
        setErrorCorreo(null);
      }
    }, 400);
  };

  const manejarCambioNombre = (texto) => {
    const limpio = sanitizarSoloTexto(texto);
    setNombre(limpio);
    const res = validarNombrePersona(limpio, 'nombre');
    setErrorNombre(res.valido ? null : res.mensaje);
  };

  const manejarCambioApellido = (texto) => {
    const limpio = sanitizarSoloTexto(texto);
    setApellido(limpio);
    const res = validarNombrePersona(limpio, 'apellido');
    setErrorApellido(res.valido ? null : res.mensaje);
  };

  const manejarCambioTipoCedula = (nuevoTipo) => {
    setTipoCedula(nuevoTipo);
    if (cedula.trim() !== '') {
      ejecutarVerificacionCedula(nuevoTipo, cedula, modoEdicion ? repSeleccionado?.id : null);
    }
  };

  const manejarCambioCedula = (texto) => {
    const limpio = texto.replace(/[^a-zA-Z0-9]/g, '');
    setCedula(limpio);
    setRepresentanteExistente(null);

    const res = validarCedula(limpio);
    if (!res.valido) {
      setErrorCedula(res.mensaje);
      if (timerDebounceCedula.current) clearTimeout(timerDebounceCedula.current);
      setVerificandoCedula(false);
      return;
    }

    setErrorCedula(null);
    ejecutarVerificacionCedula(tipoCedula, limpio, modoEdicion ? repSeleccionado?.id : null);
  };

  const manejarCambioPrefijoTelefono = (nuevoPrefijo) => {
    setPrefijoTelefono(nuevoPrefijo);
    if (numeroTelefono.length === 7) {
      ejecutarVerificacionTelefono(nuevoPrefijo, numeroTelefono, modoEdicion ? repSeleccionado?.id : null);
    }
  };

  const manejarCambioTelefono = (texto) => {
    const limpio = sanitizarSoloNumeros(texto).slice(0, 7);
    setNumeroTelefono(limpio);
    if (limpio === '') {
      if (timerDebounceTelefono.current) clearTimeout(timerDebounceTelefono.current);
      setVerificandoTelefono(false);
      setErrorTelefono('El teléfono es obligatorio (7 dígitos).');
      return;
    }
    const res = validarNumeroTelefonoVE(limpio);
    if (!res.valido) {
      if (timerDebounceTelefono.current) clearTimeout(timerDebounceTelefono.current);
      setVerificandoTelefono(false);
      setErrorTelefono(res.mensaje);
      return;
    }
    setErrorTelefono(null);
    ejecutarVerificacionTelefono(prefijoTelefono, limpio, modoEdicion ? repSeleccionado?.id : null);
  };

  const manejarCambioCorreo = (texto) => {
    setCorreo(texto);
    const res = validarCorreo(texto);
    if (!res.valido) {
      if (timerDebounceCorreo.current) clearTimeout(timerDebounceCorreo.current);
      setVerificandoCorreo(false);
      setErrorCorreo(res.mensaje);
      return;
    }
    setErrorCorreo(null);
    ejecutarVerificacionCorreo(texto, modoEdicion ? repSeleccionado?.id : null);
  };

  const formularioEsValido = useMemo(() => {
    if (!validarNombrePersona(nombre, 'nombre').valido) return false;
    if (!validarNombrePersona(apellido, 'apellido').valido) return false;
    if (!validarCedula(cedula).valido) return false;
    if (numeroTelefono.length !== 7 || !validarNumeroTelefonoVE(numeroTelefono).valido) return false;
    if (!validarCorreo(correo).valido) return false;
    if (verificandoCedula || verificandoTelefono || verificandoCorreo) return false;
    if (errorCedula || errorTelefono || errorCorreo || representanteExistente) return false;
    return true;
  }, [
    nombre,
    apellido,
    cedula,
    numeroTelefono,
    correo,
    verificandoCedula,
    verificandoTelefono,
    verificandoCorreo,
    errorCedula,
    errorTelefono,
    errorCorreo,
    representanteExistente,
  ]);

  // ========== APERTURA DE MODALES ==========

  const limpiarVerificaciones = () => {
    if (timerDebounceCedula.current) clearTimeout(timerDebounceCedula.current);
    if (timerDebounceTelefono.current) clearTimeout(timerDebounceTelefono.current);
    if (timerDebounceCorreo.current) clearTimeout(timerDebounceCorreo.current);
    setVerificandoCedula(false);
    setVerificandoTelefono(false);
    setVerificandoCorreo(false);
  };

  const abrirModalCrear = () => {
    limpiarVerificaciones();
    setModoEdicion(false);
    setRepSeleccionado(null);
    setNombre('');
    setApellido('');
    setTipoCedula('V');
    setCedula('');
    setPrefijoTelefono('0414');
    setNumeroTelefono('');
    setCorreo('');
    setDireccion('');
    setErrorNombre(null);
    setErrorApellido(null);
    setErrorCedula(null);
    setErrorTelefono(null);
    setErrorCorreo(null);
    setRepresentanteExistente(null);
    setModalRepVisible(true);
  };

  const abrirModalEditar = (item) => {
    limpiarVerificaciones();
    const tel = separarTelefonoVE(item.telefono || '');
    const prefValido = PREFIJOS_REPRESENTANTE_VE.includes(tel.prefijo) ? tel.prefijo : '0414';

    setModoEdicion(true);
    setRepSeleccionado(item);
    setNombre(item.nombre || '');
    setApellido(item.apellido || '');
    setTipoCedula(item.tipo_cedula || 'V');
    setCedula(item.cedula || '');
    setPrefijoTelefono(prefValido);
    setNumeroTelefono(tel.numero || '');
    setCorreo(item.correo || '');
    setDireccion(item.direccion || '');
    setErrorNombre(null);
    setErrorApellido(null);
    setErrorCedula(null);
    setErrorTelefono(null);
    setErrorCorreo(null);
    setRepresentanteExistente(null);
    setModalRepVisible(true);
  };

  const manejarGuardarRepresentante = async () => {
    if (!formularioEsValido) return;

    const payload = {
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      tipo_cedula: tipoCedula,
      cedula: cedula.trim(),
      telefono: `${prefijoTelefono}${numeroTelefono}`,
      correo: correo.trim() || null,
      direccion: direccion.trim() || null,
    };

    try {
      if (modoEdicion && repSeleccionado) {
        await actualizarRepresentante(repSeleccionado.id, payload);
        mostrarToast('Representante actualizado correctamente.', 'success');
      } else {
        await crearRepresentante(payload);
        mostrarToast('Representante registrado correctamente.', 'success');
      }
      setModalRepVisible(false);
    } catch (err) {
      mostrarToast(err.message || 'No fue posible guardar el representante.', 'error');
    }
  };

  const solicitarCambioEstado = (item) => {
    const esActivo = item.estado === 'activo';
    const nuevoEstado = esActivo ? 'inactivo' : 'activo';

    setConfirmacion({
      visible: true,
      titulo: esActivo ? '¿Inactivar representante?' : '¿Activar representante?',
      mensaje: esActivo
        ? `${item.nombre} ${item.apellido} pasará a estado inactivo, conservando su historial y vínculos.`
        : `${item.nombre} ${item.apellido} volverá a estar activo en la academia.`,
      textoConfirmar: esActivo ? 'Inactivar' : 'Activar',
      esDestructivo: esActivo,
      onConfirmar: async () => {
        setConfirmacion((prev) => ({ ...prev, visible: false }));
        setModalRepVisible(false);
        try {
          await cambiarEstado(item.id, nuevoEstado);
          mostrarToast(
            `Representante ${nuevoEstado === 'activo' ? 'activado' : 'inactivado'} correctamente.`,
            'success'
          );
        } catch (err) {
          mostrarToast(err.message || 'No fue posible cambiar el estado.', 'error');
        }
      },
    });
  };

  // ========== GESTOR DE VÍNCULOS FAMILIARES N:M ==========

  const abrirModalVinculos = async (item) => {
    setRepVinculos({ ...item, jugadores: item.jugadores || [] });
    setIdJugadorSeleccionado('');
    setParentescoNuevo('madre');
    setEsPrincipalNuevo(false);
    setVinculoEditando(null);
    setModalVinculosVisible(true);

    try {
      const [detalle, atletas] = await Promise.all([
        obtenerDetalle(item.id, true),
        listarAtletasDisponibles(),
      ]);
      if (detalle) {
        setRepVinculos(detalle);
      }
      setAtletasDisponibles(atletas);
    } catch (err) {
      mostrarToast(err.message || 'Error al cargar los vínculos familiares.', 'error');
    }
  };

  const reutilizarRepresentanteExistente = () => {
    if (!representanteExistente) return;
    const target = representanteExistente;
    setModalRepVisible(false);
    abrirModalVinculos(target);
  };

  const opcionesAtletasPorVincular = useMemo(() => {
    const vinculadosIds = new Set((repVinculos?.jugadores || []).map((j) => j.id_jugador));
    return atletasDisponibles
      .filter((a) => !vinculadosIds.has(a.id))
      .map((a) => {
        const doc = a.cedula ? `${a.tipo_cedula || 'V'}-${a.cedula}` : 'Sin cédula';
        return {
          valor: a.id,
          etiqueta: `${a.nombre} ${a.apellido} (${doc})`,
          etiquetaCorta: `${a.nombre} ${a.apellido}`,
        };
      });
  }, [atletasDisponibles, repVinculos]);

  const manejarVincularAtleta = async () => {
    if (!repVinculos || !idJugadorSeleccionado) return;

    try {
      const { detalleActualizado } = await vincularAtleta(
        idJugadorSeleccionado,
        repVinculos.id,
        parentescoNuevo,
        esPrincipalNuevo
      );
      if (detalleActualizado) {
        setRepVinculos(detalleActualizado);
      }
      setIdJugadorSeleccionado('');
      setEsPrincipalNuevo(false);
      mostrarToast('Atleta vinculado al representante correctamente.', 'success');
    } catch (err) {
      mostrarToast(err.message || 'No fue posible vincular al atleta.', 'error');
    }
  };

  const iniciarEdicionVinculo = (jug) => {
    setVinculoEditando(jug);
    setParentescoEdit(jug.parentesco || 'padre');
    setEsPrincipalEdit(Boolean(jug.es_contacto_principal));
  };

  const manejarGuardarEdicionVinculo = async () => {
    if (!repVinculos || !vinculoEditando) return;

    try {
      const { detalleActualizado } = await actualizarVinculoAtleta(
        vinculoEditando.id_jugador,
        repVinculos.id,
        parentescoEdit,
        esPrincipalEdit
      );
      if (detalleActualizado) {
        setRepVinculos(detalleActualizado);
      }
      setVinculoEditando(null);
      mostrarToast('Vínculo familiar actualizado.', 'success');
    } catch (err) {
      mostrarToast(err.message || 'No fue posible actualizar el vínculo.', 'error');
    }
  };

  const solicitarDesvincular = (jug) => {
    if (!repVinculos) return;

    setConfirmacion({
      visible: true,
      titulo: '¿Desvincular atleta?',
      mensaje: `Se eliminará el vínculo familiar entre ${repVinculos.nombre} ${repVinculos.apellido} y ${jug.nombre} ${jug.apellido}. El representante permanecerá registrado.`,
      textoConfirmar: 'Desvincular',
      esDestructivo: true,
      onConfirmar: async () => {
        setConfirmacion((prev) => ({ ...prev, visible: false }));
        try {
          const detalleActualizado = await desvincularAtleta(jug.id_jugador, repVinculos.id);
          if (detalleActualizado) {
            setRepVinculos(detalleActualizado);
          }
          mostrarToast('Vínculo familiar eliminado.', 'success');
        } catch (err) {
          mostrarToast(err.message || 'No fue posible desvincular al atleta.', 'error');
        }
      },
    });
  };

  return (
    <View style={styles.contenedor}>
      <ScreenHeader
        variante="compact"
        titulo="Representantes y Familias"
        subtitulo="Padres, tutores y vínculos N:M"
        onVolver={onVolver}
        onCerrarSesion={onCerrarSesion}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por nombre, cédula o teléfono..."
        filtrosPildora={FILTROS_ESTADO}
        filtroActivo={filtroEstado}
        onSeleccionarFiltro={setFiltroEstado}
      />

      {cargando && !refrescando ? (
        <StateView tipo="loading" mensaje="Cargando representantes..." />
      ) : error ? (
        <StateView
          tipo="error"
          titulo="Error de conexión"
          mensaje={error}
          textoReintento="Reintentar"
          onReintentar={() => {
            limpiarError();
            cargarRepresentantes(true);
          }}
        />
      ) : (
        <FlatList
          data={representantes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listaContenido}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={refrescar}
              colors={[COLORS.brandPrimary]}
              tintColor={COLORS.brandPrimary}
            />
          }
          ListHeaderComponent={
            <View style={styles.filaMetricas}>
              <MetricCard
                etiqueta="Representantes"
                valor={metricas.totalRegistros}
                centrado
              />
              <MetricCard
                etiqueta="Con Atletas"
                valor={metricas.conAtletas}
                variante="success"
                centrado
              />
            </View>
          }
          ListEmptyComponent={
            <StateView
              tipo="empty"
              titulo="No se encontraron representantes"
              mensaje={
                busqueda
                  ? 'No hay resultados que coincidan con la búsqueda.'
                  : 'Registra padres o tutores legales con el botón (+).'
              }
            />
          }
          renderItem={({ item }) => {
            const esActivo = item.estado === 'activo';
            const totalAtletas = item.total_jugadores || 0;
            const iniciales = `${item.nombre?.charAt(0) || ''}${item.apellido?.charAt(0) || ''}`.toUpperCase();

            const badgesSecundarios = [
              {
                texto: `${totalAtletas} ${totalAtletas === 1 ? 'atleta' : 'atletas'}`,
                variante: totalAtletas > 0 ? 'primary' : 'neutral',
                icono: 'jugador',
              },
            ];

            if (item.correo) {
              badgesSecundarios.push({
                texto: item.correo,
                variante: 'neutral',
              });
            }

            return (
              <DataCard
                avatarTexto={iniciales}
                titulo={`${item.nombre} ${item.apellido}`}
                subtitulo={`${item.tipo_cedula}-${item.cedula} • ${item.telefono}`}
                badgeEstado={{
                  texto: item.estado.toUpperCase(),
                  variante: esActivo ? 'success' : 'danger',
                  onPress: () => solicitarCambioEstado(item),
                  accessibilityLabel: 'Cambiar estado del representante',
                }}
                badgesSecundarios={badgesSecundarios}
                acciones={[
                  {
                    titulo: 'Vínculos',
                    variante: 'primarySoft',
                    icono: 'jugador',
                    onPress: () => abrirModalVinculos(item),
                  },
                  {
                    titulo: 'Editar',
                    variante: 'outline',
                    icono: 'editar',
                    onPress: () => abrirModalEditar(item),
                  },
                ]}
              />
            );
          }}
        />
      )}

      <FloatingActionButton
        onPress={abrirModalCrear}
        accessibilityLabel="Registrar Representante"
      />

      {/* ================= MODAL REPRESENTANTE (CREAR / EDITAR) ================= */}
      <FormModal
        visible={modalRepVisible}
        titulo={modoEdicion ? 'Editar Representante' : 'Nuevo Representante'}
        subtitulo="Datos del padre, madre o tutor legal"
        textoGuardar={modoEdicion ? 'Actualizar' : 'Registrar'}
        cargando={guardando}
        deshabilitadoGuardar={!formularioEsValido}
        onGuardar={manejarGuardarRepresentante}
        onCerrar={() => setModalRepVisible(false)}
      >
        <Input
          label="Nombre(s) *"
          placeholder="Ej. María Elena"
          value={nombre}
          onChangeText={manejarCambioNombre}
          error={errorNombre}
          regla="Obligatorio. Solo letras (máx. 50 caracteres)"
          maxLength={50}
          mostrarContador={true}
        />

        <Input
          label="Apellido(s) *"
          placeholder="Ej. Rodríguez"
          value={apellido}
          onChangeText={manejarCambioApellido}
          error={errorApellido}
          regla="Obligatorio. Solo letras (máx. 50 caracteres)"
          maxLength={50}
          mostrarContador={true}
        />

        <View style={styles.filaCabeceraCompuesta}>
          <Text style={styles.etiquetaCampo}>Documento de Identidad *</Text>
          <Text style={styles.contadorCompuesto}>{cedula.length}/20</Text>
        </View>
        <View style={styles.filaCompuesta}>
          <Select
            valor={tipoCedula}
            opciones={OPCIONES_TIPO_CEDULA}
            onSeleccionar={manejarCambioTipoCedula}
            tituloModal="Tipo de Documento"
            anchoBoton={78}
          />
          <View style={styles.inputFlexible}>
            <Input
              placeholder="Ej. 15444333"
              value={cedula}
              onChangeText={manejarCambioCedula}
              error={errorCedula}
              aviso={
                verificandoCedula
                  ? 'Verificando documento...'
                  : cedula.length >= 4 && !errorCedula && !representanteExistente
                    ? '✓ Documento disponible'
                    : null
              }
              regla="4 a 20 caracteres alfanuméricos"
              maxLength={20}
              mostrarContador={false}
            />
          </View>
        </View>

        {/* Aviso de Reutilización Familiar (RF-DEP-04) */}
        {!modoEdicion && Boolean(representanteExistente) && (
          <View style={styles.tarjetaReutilizacion}>
            <Text style={styles.tituloReutilizacion}>
              Representante ya registrado
            </Text>
            <Text style={styles.textoReutilizacion}>
              {representanteExistente.nombre} {representanteExistente.apellido} ({representanteExistente.tipo_cedula}-{representanteExistente.cedula}) ya existe en la academia. Puedes reutilizarlo para vincular otro hermano sin duplicar registros.
            </Text>
            <Button
              titulo="Reutilizar y Abrir Vínculos"
              onPress={reutilizarRepresentanteExistente}
              variante="primary"
              style={styles.botonReutilizar}
            />
          </View>
        )}

        <View style={styles.filaCabeceraCompuesta}>
          <Text style={styles.etiquetaCampo}>Teléfono Móvil (Venezuela) *</Text>
          <Text style={styles.contadorCompuesto}>{numeroTelefono.length}/7</Text>
        </View>
        <View style={styles.filaCompuesta}>
          <Select
            valor={prefijoTelefono}
            opciones={OPCIONES_PREFIJO_TELEFONO}
            onSeleccionar={manejarCambioPrefijoTelefono}
            tituloModal="Prefijo Móvil"
            anchoBoton={96}
          />
          <View style={styles.inputFlexible}>
            <Input
              placeholder="1234567"
              value={numeroTelefono}
              onChangeText={manejarCambioTelefono}
              error={errorTelefono}
              aviso={
                verificandoTelefono
                  ? 'Verificando teléfono...'
                  : numeroTelefono.length === 7 && !errorTelefono
                    ? '✓ Teléfono disponible'
                    : null
              }
              regla="7 dígitos numéricos (11 dígitos en total)"
              keyboardType="numeric"
              maxLength={7}
              mostrarContador={false}
            />
          </View>
        </View>

        <Input
          label="Correo Electrónico (Opcional)"
          placeholder="correo@ejemplo.com"
          value={correo}
          onChangeText={manejarCambioCorreo}
          error={errorCorreo}
          aviso={
            verificandoCorreo
              ? 'Verificando correo...'
              : correo.trim() !== '' && !errorCorreo
                ? '✓ Correo disponible'
                : null
          }
          keyboardType="email-address"
          autoCapitalize="none"
          maxLength={150}
          mostrarContador={true}
        />

        <Input
          label="Dirección de Habitación (Opcional)"
          placeholder="Ej. Av. Lara, Barquisimeto"
          value={direccion}
          onChangeText={setDireccion}
          maxLength={250}
          mostrarContador={true}
        />

        {modoEdicion && repSeleccionado && (
          <Button
            titulo={repSeleccionado.estado === 'activo' ? 'Inactivar Representante' : 'Activar Representante'}
            variante="outline"
            onPress={() => solicitarCambioEstado(repSeleccionado)}
            style={styles.botonEstadoSecundario}
          />
        )}
      </FormModal>

      {/* ================= MODAL GESTOR DE VÍNCULOS FAMILIARES N:M ================= */}
      <FormModal
        visible={modalVinculosVisible}
        titulo="Vínculos Familiares"
        subtitulo={
          repVinculos
            ? `${repVinculos.nombre} ${repVinculos.apellido} (${repVinculos.tipo_cedula}-${repVinculos.cedula})`
            : ''
        }
        textoGuardar="Listo"
        onGuardar={() => setModalVinculosVisible(false)}
        onCerrar={() => setModalVinculosVisible(false)}
      >
        <Text style={styles.seccionModalTitulo}>Atletas Vinculados</Text>

        {cargandoDetalle ? (
          <View style={styles.cargaDetalleBox}>
            <ActivityIndicator size="small" color={COLORS.brandPrimary} />
            <Text style={styles.textoCargaDetalle}>Cargando grupo familiar...</Text>
          </View>
        ) : (repVinculos?.jugadores || []).length === 0 ? (
          <View style={styles.cajaVaciaVinculos}>
            <Text style={styles.textoCajaVacia}>
              Este representante aún no tiene atletas vinculados. Usa el formulario inferior para asociar uno o más hermanos.
            </Text>
          </View>
        ) : (
          <View style={styles.listaVinculos}>
            {(repVinculos?.jugadores || []).map((jug) => {
              const estaEditando = vinculoEditando?.id_jugador === jug.id_jugador;
              const docJug = jug.cedula ? `${jug.tipo_cedula || 'V'}-${jug.cedula}` : 'Sin cédula';

              return (
                <View key={jug.id_jugador} style={styles.itemVinculo}>
                  <View style={styles.itemVinculoCabecera}>
                    <View style={styles.itemVinculoInfo}>
                      <Text style={styles.itemVinculoNombre} numberOfLines={1}>
                        {jug.nombre} {jug.apellido}
                      </Text>
                      <Text style={styles.itemVinculoSub}>{docJug}</Text>
                    </View>
                    <View style={styles.itemVinculoBadges}>
                      <Badge
                        texto={ETIQUETA_PARENTESCO[jug.parentesco] || jug.parentesco}
                        variante="primary"
                      />
                      {jug.es_contacto_principal && (
                        <Badge texto="Principal" variante="success" />
                      )}
                    </View>
                  </View>

                  {estaEditando ? (
                    <View style={styles.cajaEdicionVinculo}>
                      <Text style={styles.etiquetaCampo}>Parentesco</Text>
                      <Select
                        valor={parentescoEdit}
                        opciones={OPCIONES_PARENTESCO}
                        onSeleccionar={setParentescoEdit}
                        tituloModal="Seleccionar Parentesco"
                      />
                      <ToggleCheck
                        activo={esPrincipalEdit}
                        onToggle={() => setEsPrincipalEdit((v) => !v)}
                        etiqueta="Contacto principal del atleta"
                        style={styles.toggleVinculo}
                      />
                      <View style={styles.filaBotonesVinculo}>
                        <Button
                          titulo="Cancelar"
                          variante="outline"
                          onPress={() => setVinculoEditando(null)}
                          style={styles.botonMitad}
                        />
                        <Button
                          titulo="Guardar"
                          variante="primary"
                          cargando={guardando}
                          onPress={manejarGuardarEdicionVinculo}
                          style={styles.botonMitad}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.filaBotonesVinculo}>
                      <Button
                        titulo="Editar vínculo"
                        variante="outline"
                        onPress={() => iniciarEdicionVinculo(jug)}
                        style={styles.botonMitad}
                      />
                      <Button
                        titulo="Desvincular"
                        variante="outline"
                        onPress={() => solicitarDesvincular(jug)}
                        style={styles.botonMitad}
                      />
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.separadorSeccion} />

        <Text style={styles.seccionModalTitulo}>Vincular Atleta (Hermano / Familiar)</Text>

        {opcionesAtletasPorVincular.length === 0 ? (
          <View style={styles.cajaVaciaVinculos}>
            <Text style={styles.textoCajaVacia}>
              No hay más atletas activos disponibles para vincular a este representante.
            </Text>
          </View>
        ) : (
          <View style={styles.cajaNuevoVinculo}>
            <Text style={styles.etiquetaCampo}>Atleta *</Text>
            <Select
              valor={idJugadorSeleccionado}
              opciones={opcionesAtletasPorVincular}
              onSeleccionar={setIdJugadorSeleccionado}
              tituloModal="Seleccionar Atleta"
              placeholder="Elegir atleta activo..."
            />

            <Text style={[styles.etiquetaCampo, styles.margenSuperiorMd]}>Parentesco *</Text>
            <Select
              valor={parentescoNuevo}
              opciones={OPCIONES_PARENTESCO}
              onSeleccionar={setParentescoNuevo}
              tituloModal="Parentesco con el Atleta"
            />

            <ToggleCheck
              activo={esPrincipalNuevo}
              onToggle={() => setEsPrincipalNuevo((v) => !v)}
              etiqueta="Marcar como contacto principal del atleta"
              style={styles.toggleVinculo}
            />

            <Button
              titulo="Vincular Atleta"
              variante="primary"
              cargando={guardando}
              deshabilitado={!idJugadorSeleccionado}
              onPress={manejarVincularAtleta}
              style={styles.botonVincular}
            />
          </View>
        )}
      </FormModal>

      <ConfirmBottomSheet
        visible={confirmacion.visible}
        titulo={confirmacion.titulo}
        mensaje={confirmacion.mensaje}
        textoConfirmar={confirmacion.textoConfirmar}
        esDestructivo={confirmacion.esDestructivo}
        cargando={guardando}
        onConfirmar={confirmacion.onConfirmar}
        onCancelar={() => setConfirmacion((prev) => ({ ...prev, visible: false }))}
      />

      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        tipo={toast.tipo}
        onCerrar={ocultarToast}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  listaContenido: {
    padding: SPACING.base,
    paddingBottom: 130,
  },
  filaMetricas: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.base,
  },
  etiquetaCampo: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  filaCabeceraCompuesta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  contadorCompuesto: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  filaCompuesta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  inputFlexible: {
    flex: 1,
  },
  tarjetaReutilizacion: {
    backgroundColor: COLORS.brandPrimarySoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.brandPrimary,
    padding: SPACING.md,
    marginBottom: SPACING.base,
  },
  tituloReutilizacion: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.brandPrimary,
    marginBottom: SPACING.xs,
  },
  textoReutilizacion: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  botonReutilizar: {
    marginTop: SPACING.xs,
  },
  botonEstadoSecundario: {
    marginTop: SPACING.sm,
  },
  seccionModalTitulo: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  cargaDetalleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.base,
  },
  textoCargaDetalle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  cajaVaciaVinculos: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  textoCajaVacia: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  listaVinculos: {
    gap: SPACING.sm,
  },
  itemVinculo: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    padding: SPACING.md,
  },
  itemVinculoCabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  itemVinculoInfo: {
    flex: 1,
  },
  itemVinculoNombre: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  itemVinculoSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  itemVinculoBadges: {
    flexDirection: 'row',
    gap: SPACING.xs,
    flexWrap: 'wrap',
  },
  cajaEdicionVinculo: {
    marginTop: SPACING.xs,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  filaBotonesVinculo: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  botonMitad: {
    flex: 1,
  },
  separadorSeccion: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginVertical: SPACING.base,
  },
  cajaNuevoVinculo: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    padding: SPACING.md,
  },
  margenSuperiorMd: {
    marginTop: SPACING.md,
  },
  toggleVinculo: {
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  botonVincular: {
    marginTop: SPACING.xs,
  },
});
