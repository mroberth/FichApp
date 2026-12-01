// src/screens/AtletasScreen.js
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme/tokens';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Toast } from '../components/Toast';
import { ConfirmBottomSheet } from '../components/ConfirmBottomSheet';
import { Select } from '../components/Select';
import { CalendarPickerModal } from '../components/CalendarPickerModal';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { MetricCard } from '../components/MetricCard';
import { DataCard } from '../components/DataCard';
import { StateView } from '../components/StateView';
import { FloatingActionButton } from '../components/FloatingActionButton';
import { FormModal } from '../components/FormModal';
import { ToggleCheck } from '../components/ToggleCheck';
import { IconoCalendario } from '../components/Icons';
import { useJugadores } from '../hooks/useJugadores';
import {
  sanitizarSoloTexto,
  sanitizarSoloNumeros,
  validarNombrePersona,
  validarFechaNacimientoAtleta,
  validarCedula,
  validarNumeroTelefonoVE,
  PREFIJOS_TELEFONO_VE,
  separarTelefonoVE,
} from '../utils/validators';

const OPCIONES_TIPO_CEDULA = [
  { valor: 'V', etiqueta: 'V — Venezolano', etiquetaCorta: 'V' },
  { valor: 'E', etiqueta: 'E — Extranjero', etiquetaCorta: 'E' },
  { valor: 'P', etiqueta: 'P — Pasaporte', etiquetaCorta: 'P' },
];

const OPCIONES_GENERO = [
  { valor: 'M', etiqueta: 'Masculino (M)', etiquetaCorta: 'Masculino' },
  { valor: 'F', etiqueta: 'Femenino (F)', etiquetaCorta: 'Femenino' },
];

const OPCIONES_FILTRO_GENERO = [
  { valor: 'todos', etiqueta: 'Todos los géneros', etiquetaCorta: 'Todos' },
  { valor: 'M', etiqueta: 'Masculino (M)', etiquetaCorta: 'Masculino' },
  { valor: 'F', etiqueta: 'Femenino (F)', etiquetaCorta: 'Femenino' },
];

const OPCIONES_FILTRO_ESTADO = [
  { valor: 'todos', etiqueta: 'Todos los estados', etiquetaCorta: 'Todos' },
  { valor: 'activo', etiqueta: 'Atletas Activos', etiquetaCorta: 'Activos' },
  { valor: 'inactivo', etiqueta: 'Atletas Inactivos', etiquetaCorta: 'Inactivos' },
  { valor: 'retirado', etiqueta: 'Atletas Retirados', etiquetaCorta: 'Retirados' },
];

const OPCIONES_GRUPO_SANGUINEO = [
  { valor: 'O+', etiqueta: 'O Positivo (O+)', etiquetaCorta: 'O+' },
  { valor: 'O-', etiqueta: 'O Negativo (O-)', etiquetaCorta: 'O-' },
  { valor: 'A+', etiqueta: 'A Positivo (A+)', etiquetaCorta: 'A+' },
  { valor: 'A-', etiqueta: 'A Negativo (A-)', etiquetaCorta: 'A-' },
  { valor: 'B+', etiqueta: 'B Positivo (B+)', etiquetaCorta: 'B+' },
  { valor: 'B-', etiqueta: 'B Negativo (B-)', etiquetaCorta: 'B-' },
  { valor: 'AB+', etiqueta: 'AB Positivo (AB+)', etiquetaCorta: 'AB+' },
  { valor: 'AB-', etiqueta: 'AB Negativo (AB-)', etiquetaCorta: 'AB-' },
];

const OPCIONES_PREFIJO_TELEFONO = PREFIJOS_TELEFONO_VE.map((pref) => ({
  valor: pref,
  etiqueta: `${pref} — ${
    pref === '0412' || pref === '0422' ? 'Digitel' : pref === '0414' || pref === '0424' ? 'Movistar' : 'Movilnet'
  }`,
  etiquetaCorta: pref,
}));

function calcularEdad(fechaNacimiento) {
  if (!fechaNacimiento) return null;
  const hoy = new Date();
  const fecha = new Date(fechaNacimiento + 'T00:00:00');
  let edad = hoy.getFullYear() - fecha.getFullYear();
  const m = hoy.getMonth() - fecha.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < fecha.getDate())) {
    edad--;
  }
  return edad;
}

export const AtletasScreen = React.memo(({ usuarioActual, onVolver, onCerrarSesion }) => {
  const {
    jugadores,
    total,
    cargando,
    refrescando,
    guardando,
    error,
    filtroGenero,
    setFiltroGenero,
    filtroEstado,
    setFiltroEstado,
    busqueda,
    setBusqueda,
    limpiarError,
    cargarJugadores,
    refrescar,
    crearJugador,
    actualizarJugador,
    cambiarEstado,
    eliminarJugador,
    guardarFichaMedica,
    obtenerFichaMedica,
    verificarDisponibilidadCedula,
  } = useJugadores();

  // Toast State
  const [toast, setToast] = useState({ visible: false, mensaje: '', tipo: 'info' });
  const mostrarToast = (mensaje, tipo = 'info') => {
    setToast({ visible: true, mensaje, tipo });
  };
  const ocultarToast = () => {
    setToast((prev) => ({ ...prev, visible: false }));
  };

  // Modal Atleta (Inscripción / Edición)
  const [modalAtletaVisible, setModalAtletaVisible] = useState(false);
  const [modoEdicionAtleta, setModoEdicionAtleta] = useState(false);
  const [atletaSeleccionado, setAtletaSeleccionado] = useState(null);

  // Campos Formulario Atleta
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [genero, setGenero] = useState('M');
  const [poseeCedula, setPoseeCedula] = useState(false);
  const [tipoCedula, setTipoCedula] = useState('V');
  const [cedula, setCedula] = useState('');
  const [cedulaDisponible, setCedulaDisponible] = useState(true);
  const [verificandoCedula, setVerificandoCedula] = useState(false);
  const [errorNombre, setErrorNombre] = useState(null);
  const [errorApellido, setErrorApellido] = useState(null);
  const [errorFechaNacimiento, setErrorFechaNacimiento] = useState(null);
  const [errorCedula, setErrorCedula] = useState(null);
  const timerDebounceCedula = useRef(null);

  // Modal Calendario
  const [calendarioVisible, setCalendarioVisible] = useState(false);
  const [campoFechaDestino, setCampoFechaDestino] = useState('nacimiento'); // 'nacimiento' o 'certificado'

  // Modal Ficha Médica Satélite (RF-DEP-03)
  const [modalFichaVisible, setModalFichaVisible] = useState(false);
  const [atletaFicha, setAtletaFicha] = useState(null);
  const [grupoSanguineo, setGrupoSanguineo] = useState('O+');
  const [alergias, setAlergias] = useState('');
  const [condicionMedica, setCondicionMedica] = useState('');
  const [contactoEmergencia, setContactoEmergencia] = useState('');
  const [prefijoEmergencia, setPrefijoEmergencia] = useState('0414');
  const [numeroEmergencia, setNumeroEmergencia] = useState('');
  const [fechaCertificado, setFechaCertificado] = useState('');
  const [errorContactoEmergencia, setErrorContactoEmergencia] = useState(null);
  const [errorNumeroEmergencia, setErrorNumeroEmergencia] = useState(null);

  // BottomSheet de Confirmación (Acciones destructivas / Estado)
  const [sheetConfirmVisible, setSheetConfirmVisible] = useState(false);
  const [accionConfirmar, setAccionConfirmar] = useState(null); // { tipo: 'cambiarEstado' | 'eliminar', atleta: object }

  // Limpiar timer debounce al desmontar
  useEffect(() => {
    return () => {
      if (timerDebounceCedula.current) clearTimeout(timerDebounceCedula.current);
    };
  }, []);

  // Métricas rápidas (dentro del scroll)
  const metricas = useMemo(() => {
    const totalRegistros = jugadores.length;
    const conFicha = jugadores.filter((j) => j.tiene_ficha_medica).length;
    const sinCedula = jugadores.filter((j) => !j.cedula).length;

    return { totalRegistros, conFicha, sinCedula };
  }, [jugadores]);

  // Límites de calendario para fecha de nacimiento (mínimo 3 años, máximo 80 años)
  const rangoCalendarioNacimiento = useMemo(() => {
    const hoy = new Date();
    const anioMax = hoy.getFullYear() - 3;
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return {
      fechaMaxima: `${anioMax}-${mes}-${dia}`,
      anioMinimo: hoy.getFullYear() - 80,
      anioMaximo: anioMax,
      anioInicialDefecto: hoy.getFullYear() - 10,
    };
  }, []);

  // Validación en tiempo real de Nombre, Apellido y Fecha de Nacimiento
  const manejarCambioNombre = (val) => {
    const sanitizado = sanitizarSoloTexto(val);
    setNombre(sanitizado);
    const res = validarNombrePersona(sanitizado, 'El nombre', true);
    setErrorNombre(res.valido ? null : res.mensaje);
  };

  const manejarCambioApellido = (val) => {
    const sanitizado = sanitizarSoloTexto(val);
    setApellido(sanitizado);
    const res = validarNombrePersona(sanitizado, 'El apellido', true);
    setErrorApellido(res.valido ? null : res.mensaje);
  };

  const manejarCambioFechaNacimiento = (fecha) => {
    setFechaNacimiento(fecha);
    const res = validarFechaNacimientoAtleta(fecha);
    setErrorFechaNacimiento(res.valido ? null : res.mensaje);
  };

  // Manejador Debounce para Cédula
  const manejarCambioCedula = (valor, tipoDoc = tipoCedula) => {
    const sanitizado = sanitizarSoloNumeros(valor);
    setCedula(sanitizado);

    if (sanitizado === '') {
      setErrorCedula('El número de cédula es obligatorio.');
      setCedulaDisponible(false);
      setVerificandoCedula(false);
      if (timerDebounceCedula.current) clearTimeout(timerDebounceCedula.current);
      return;
    }

    const res = validarCedula(sanitizado);
    if (!res.valido) {
      setErrorCedula(res.mensaje);
      setCedulaDisponible(false);
      setVerificandoCedula(false);
      if (timerDebounceCedula.current) clearTimeout(timerDebounceCedula.current);
      return;
    }

    setErrorCedula(null);
    setVerificandoCedula(true);

    if (timerDebounceCedula.current) clearTimeout(timerDebounceCedula.current);

    timerDebounceCedula.current = setTimeout(async () => {
      try {
        const excluirId = modoEdicionAtleta && atletaSeleccionado ? atletaSeleccionado.id : null;
        const resp = await verificarDisponibilidadCedula(tipoDoc, sanitizado, excluirId);
        if (resp && resp.disponible === false) {
          setErrorCedula(resp.mensaje || 'Esta cédula ya está registrada en la academia.');
          setCedulaDisponible(false);
        } else {
          setErrorCedula(null);
          setCedulaDisponible(true);
        }
      } catch {
        // Red silenciosa
      } finally {
        setVerificandoCedula(false);
      }
    }, 400);
  };

  const manejarCambioTipoCedula = (nuevoTipo) => {
    setTipoCedula(nuevoTipo);
    if (poseeCedula && cedula.trim() !== '') {
      manejarCambioCedula(cedula, nuevoTipo);
    }
  };

  // Abrir Modal Crear Atleta
  const abrirModalCrearAtleta = () => {
    setModoEdicionAtleta(false);
    setAtletaSeleccionado(null);
    setNombre('');
    setApellido('');
    setFechaNacimiento('');
    setGenero('M');
    setPoseeCedula(false);
    setTipoCedula('V');
    setCedula('');
    setErrorNombre(null);
    setErrorApellido(null);
    setErrorFechaNacimiento(null);
    setErrorCedula(null);
    setCedulaDisponible(true);
    setVerificandoCedula(false);
    setModalAtletaVisible(true);
  };

  // Abrir Modal Editar Atleta
  const abrirModalEditarAtleta = (atleta) => {
    setModoEdicionAtleta(true);
    setAtletaSeleccionado(atleta);
    setNombre(atleta.nombre);
    setApellido(atleta.apellido);
    setFechaNacimiento(atleta.fecha_nacimiento);
    setGenero(atleta.genero);
    const tieneDoc = Boolean(atleta.cedula);
    setPoseeCedula(tieneDoc);
    setTipoCedula(atleta.tipo_cedula || 'V');
    setCedula(atleta.cedula || '');
    setErrorNombre(null);
    setErrorApellido(null);
    const valFecha = validarFechaNacimientoAtleta(atleta.fecha_nacimiento);
    setErrorFechaNacimiento(valFecha.valido ? null : valFecha.mensaje);
    setErrorCedula(null);
    setCedulaDisponible(true);
    setVerificandoCedula(false);
    setModalAtletaVisible(true);
  };

  const formularioAtletaEsValido =
    validarNombrePersona(nombre, 'El nombre', true).valido &&
    validarNombrePersona(apellido, 'El apellido', true).valido &&
    validarFechaNacimientoAtleta(fechaNacimiento).valido &&
    (!poseeCedula ||
      (validarCedula(cedula).valido &&
        cedulaDisponible &&
        !errorCedula &&
        !verificandoCedula));

  // Guardar Atleta (Crear o Editar)
  const manejarGuardarAtleta = async () => {
    const valNombre = validarNombrePersona(nombre, 'El nombre', true);
    const valApellido = validarNombrePersona(apellido, 'El apellido', true);
    const valFecha = validarFechaNacimientoAtleta(fechaNacimiento);

    if (!valNombre.valido) {
      setErrorNombre(valNombre.mensaje);
      mostrarToast(valNombre.mensaje, 'error');
      return;
    }

    if (!valApellido.valido) {
      setErrorApellido(valApellido.mensaje);
      mostrarToast(valApellido.mensaje, 'error');
      return;
    }

    if (!valFecha.valido) {
      setErrorFechaNacimiento(valFecha.mensaje);
      mostrarToast(valFecha.mensaje, 'error');
      return;
    }

    if (poseeCedula) {
      if (verificandoCedula) {
        mostrarToast('Espera un momento mientras verificamos la cédula.', 'info');
        return;
      }
      if (!cedula || !cedulaDisponible || errorCedula) {
        mostrarToast(errorCedula || 'Ingresa una cédula válida y disponible.', 'error');
        return;
      }
    }

    try {
      const datosAtleta = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        fecha_nacimiento: fechaNacimiento,
        genero,
        tipo_cedula: poseeCedula ? tipoCedula : null,
        cedula: poseeCedula ? cedula.trim() : null,
        estado: modoEdicionAtleta && atletaSeleccionado ? atletaSeleccionado.estado : 'activo',
      };

      if (modoEdicionAtleta && atletaSeleccionado) {
        await actualizarJugador(atletaSeleccionado.id, datosAtleta);
        mostrarToast('Atleta actualizado exitosamente.', 'success');
      } else {
        await crearJugador(datosAtleta);
        mostrarToast('Atleta inscrito exitosamente.', 'success');
      }

      setModalAtletaVisible(false);
    } catch (err) {
      mostrarToast(err.message || 'Error al guardar los datos del atleta.', 'error');
    }
  };

  // Abrir Modal Ficha Médica (RF-DEP-03)
  const abrirModalFichaMedica = async (atleta) => {
    setAtletaFicha(atleta);
    setGrupoSanguineo('O+');
    setAlergias('');
    setCondicionMedica('');
    setContactoEmergencia('');
    setPrefijoEmergencia('0414');
    setNumeroEmergencia('');
    setFechaCertificado('');
    setErrorContactoEmergencia(null);
    setErrorNumeroEmergencia(null);

    try {
      const ficha = await obtenerFichaMedica(atleta.id);
      if (ficha) {
        if (ficha.grupo_sanguineo) setGrupoSanguineo(ficha.grupo_sanguineo);
        if (ficha.alergias) setAlergias(ficha.alergias);
        if (ficha.condicion_medica) setCondicionMedica(ficha.condicion_medica);
        if (ficha.contacto_emergencia) setContactoEmergencia(ficha.contacto_emergencia);
        if (ficha.numero_emergencia) {
          const sep = separarTelefonoVE(ficha.numero_emergencia);
          setPrefijoEmergencia(sep.prefijo);
          setNumeroEmergencia(sep.numero);
        }
        if (ficha.fecha_certificado_medico) setFechaCertificado(ficha.fecha_certificado_medico);
      }
    } catch {
      // Si no existe, se abre vacía para carga diferida
    }

    setModalFichaVisible(true);
  };

  const manejarCambioContactoEmergencia = (val) => {
    setContactoEmergencia(val);
    if (!val.trim()) {
      setErrorContactoEmergencia(null);
      return;
    }
    const res = validarNombrePersona(val, 'El contacto', false);
    setErrorContactoEmergencia(res.valido ? null : res.mensaje);
  };

  const manejarCambioNumeroEmergencia = (val) => {
    const sanitizado = sanitizarSoloNumeros(val);
    setNumeroEmergencia(sanitizado);
    const res = validarNumeroTelefonoVE(sanitizado);
    setErrorNumeroEmergencia(res.valido ? null : res.mensaje);
  };

  // Guardar Ficha Médica Satélite (UPSERT)
  const manejarGuardarFichaMedica = async () => {
    if (!atletaFicha) return;

    if (errorContactoEmergencia || errorNumeroEmergencia) {
      mostrarToast('Corrige los campos marcados antes de guardar.', 'error');
      return;
    }

    let telefonoCompleto = null;
    if (numeroEmergencia.trim() !== '') {
      telefonoCompleto = `${prefijoEmergencia}${numeroEmergencia.trim()}`;
    }

    try {
      await guardarFichaMedica(atletaFicha.id, {
        grupo_sanguineo: grupoSanguineo,
        alergias: alergias.trim() || null,
        condicion_medica: condicionMedica.trim() || null,
        contacto_emergencia: contactoEmergencia.trim() || null,
        numero_emergencia: telefonoCompleto,
        fecha_certificado_medico: fechaCertificado || null,
      });

      mostrarToast('Ficha médica actualizada exitosamente.', 'success');
      setModalFichaVisible(false);
    } catch (err) {
      mostrarToast(err.message || 'Error al guardar la ficha médica.', 'error');
    }
  };

  // Confirmar Acción de Estado o Retiro
  const ejecutarAccionConfirmada = async () => {
    if (!accionConfirmar) return;

    try {
      if (accionConfirmar.tipo === 'cambiarEstado') {
        const nuevoEstado = accionConfirmar.atleta.estado === 'activo' ? 'inactivo' : 'activo';
        await cambiarEstado(accionConfirmar.atleta.id, nuevoEstado);
        mostrarToast(`Atleta marcado como ${nuevoEstado}.`, 'success');
      } else if (accionConfirmar.tipo === 'eliminar') {
        await eliminarJugador(accionConfirmar.atleta.id);
        mostrarToast('Atleta retirado del sistema.', 'info');
      }
    } catch (err) {
      mostrarToast(err.message || 'Error al procesar la acción.', 'error');
    } finally {
      setSheetConfirmVisible(false);
      setAccionConfirmar(null);
    }
  };

  const solicitarCambioEstado = (atleta) => {
    setAccionConfirmar({ tipo: 'cambiarEstado', atleta });
    setSheetConfirmVisible(true);
  };

  return (
    <View style={styles.pantalla}>
      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        tipo={toast.tipo}
        onCerrar={ocultarToast}
      />

      <ScreenHeader
        variante="compact"
        titulo="Atletas & Ficha Médica"
        subtitulo={usuarioActual?.academia_nombre || 'Obelisco FC'}
        onVolver={onVolver}
        onCerrarSesion={onCerrarSesion}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar atleta por nombre o cédula..."
        selectores={[
          {
            etiqueta: 'Género',
            valor: filtroGenero,
            opciones: OPCIONES_FILTRO_GENERO,
            onSeleccionar: setFiltroGenero,
            tituloModal: 'Filtrar por Género',
          },
          {
            etiqueta: 'Estado',
            valor: filtroEstado,
            opciones: OPCIONES_FILTRO_ESTADO,
            onSeleccionar: setFiltroEstado,
            tituloModal: 'Filtrar por Estado',
          },
        ]}
      />

      {/* Listado de Atletas */}
      {cargando && !refrescando ? (
        <StateView tipo="loading" titulo="Cargando plantilla de atletas..." />
      ) : (
        <FlatList
          data={jugadores}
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
                etiqueta="Atletas"
                valor={metricas.totalRegistros}
                centrado
              />
              <MetricCard
                etiqueta="Ficha al Día"
                valor={metricas.conFicha}
                variante="success"
                centrado
              />
              <MetricCard
                etiqueta="Sin Cédula"
                valor={metricas.sinCedula}
                variante="warning"
                centrado
              />
            </View>
          }
          ListEmptyComponent={
            <StateView
              tipo="empty"
              titulo="No se encontraron atletas"
              mensaje={
                busqueda
                  ? 'No hay resultados que coincidan con la búsqueda.'
                  : 'Registra los primeros atletas de la academia con el botón (+).'
              }
            />
          }
          renderItem={({ item }) => {
            const edad = calcularEdad(item.fecha_nacimiento);
            const esActivo = item.estado === 'activo';
            const tieneFicha = item.tiene_ficha_medica;
            const iniciales = `${item.nombre?.charAt(0) || ''}${item.apellido?.charAt(0) || ''}`.toUpperCase();

            return (
              <DataCard
                avatarTexto={iniciales}
                titulo={`${item.nombre} ${item.apellido}`}
                subtitulo={`${
                  item.cedula ? `${item.tipo_cedula || 'V'}-${item.cedula}` : 'Menor sin cédula'
                } • ${edad !== null ? `${edad} años` : item.fecha_nacimiento}`}
                badgeEstado={{
                  texto: item.estado.toUpperCase(),
                  variante: esActivo ? 'success' : 'danger',
                  onPress: () => solicitarCambioEstado(item),
                  accessibilityLabel: 'Cambiar estado del atleta',
                }}
                badgesSecundarios={[
                  {
                    texto: item.genero === 'M' ? 'Masculino' : 'Femenino',
                    variante: 'neutral',
                  },
                  {
                    texto: tieneFicha
                      ? `Ficha (${item.grupo_sanguineo || 'Al día'})`
                      : 'Ficha pendiente',
                    variante: tieneFicha ? 'success' : 'warning',
                    icono: 'corazon',
                  },
                ]}
                acciones={[
                  {
                    titulo: 'Ficha Médica',
                    variante: 'primarySoft',
                    icono: 'corazon',
                    onPress: () => abrirModalFichaMedica(item),
                  },
                  {
                    titulo: 'Editar',
                    variante: 'outline',
                    icono: 'editar',
                    onPress: () => abrirModalEditarAtleta(item),
                  },
                ]}
              />
            );
          }}
        />
      )}

      <FloatingActionButton
        onPress={abrirModalCrearAtleta}
        accessibilityLabel="Inscribir Atleta"
      />

      {/* ================= MODAL ATLETA (CREAR / EDITAR) ================= */}
      <FormModal
        visible={modalAtletaVisible}
        titulo={modoEdicionAtleta ? 'Editar Datos del Atleta' : 'Inscripción de Atleta'}
        subtitulo="Datos civiles esenciales para el registro deportivo"
        textoGuardar={modoEdicionAtleta ? 'Actualizar' : 'Inscribir'}
        cargando={guardando}
        deshabilitadoGuardar={!formularioAtletaEsValido}
        onGuardar={manejarGuardarAtleta}
        onCerrar={() => setModalAtletaVisible(false)}
      >
        <Input
          label="Nombre(s) del Atleta *"
          placeholder="Ej. Santiago Andrés"
          value={nombre}
          onChangeText={manejarCambioNombre}
          error={errorNombre}
          regla="Obligatorio. Solo letras (mín. 2 caracteres)"
          maxLength={50}
          mostrarContador={true}
        />

        <Input
          label="Apellido(s) del Atleta *"
          placeholder="Ej. Morales Pérez"
          value={apellido}
          onChangeText={manejarCambioApellido}
          error={errorApellido}
          regla="Obligatorio. Solo letras (mín. 2 caracteres)"
          maxLength={50}
          mostrarContador={true}
        />

        {/* Selector de Fecha de Nacimiento */}
        <View style={styles.campoFecha}>
          <Text style={styles.etiquetaCampo}>Fecha de Nacimiento *</Text>
          <TouchableOpacity
            style={[styles.botonFechaInput, Boolean(errorFechaNacimiento) && styles.botonFechaError]}
            onPress={() => {
              setCampoFechaDestino('nacimiento');
              setCalendarioVisible(true);
            }}
            activeOpacity={0.8}
          >
            <IconoCalendario size={18} color={errorFechaNacimiento ? COLORS.danger : COLORS.brandPrimary} />
            <Text style={[styles.textoFechaInput, !fechaNacimiento && styles.textoFechaPlaceholder]}>
              {fechaNacimiento
                ? `${fechaNacimiento} (${calcularEdad(fechaNacimiento)} años)`
                : 'Seleccionar fecha en calendario...'}
            </Text>
          </TouchableOpacity>
          {Boolean(errorFechaNacimiento) ? (
            <Text style={styles.textoErrorCampo}>{errorFechaNacimiento}</Text>
          ) : (
            <Text style={styles.textoReglaCampo}>Obligatorio. Edad permitida: 3 a 80 años cumplidos</Text>
          )}
        </View>

        <View style={styles.campoSelector}>
          <Text style={styles.etiquetaCampo}>Género *</Text>
          <Select
            valor={genero}
            opciones={OPCIONES_GENERO}
            onSeleccionar={setGenero}
            tituloModal="Seleccionar Género"
          />
        </View>

        <ToggleCheck
          etiqueta="¿Posee Cédula de Identidad?"
          valor={poseeCedula}
          onCambiar={(activo) => {
            setPoseeCedula(activo);
            if (!activo) {
              setErrorCedula(null);
              setCedulaDisponible(true);
              setVerificandoCedula(false);
            } else if (cedula.trim()) {
              manejarCambioCedula(cedula, tipoCedula);
            }
          }}
        />

        {poseeCedula ? (
          <>
            <View style={styles.filaCabeceraCompuesta}>
              <Text style={styles.etiquetaCampo}>Documento de Identidad *</Text>
              <Text style={styles.contadorCompuesto}>
                {cedula ? cedula.length : 0}/12
              </Text>
            </View>
            <View style={styles.filaCedulaCompuesta}>
              <Select
                valor={tipoCedula}
                opciones={OPCIONES_TIPO_CEDULA}
                onSeleccionar={manejarCambioTipoCedula}
                tituloModal="Tipo de Documento"
                anchoBoton={78}
              />
              <View style={styles.inputCedulaFlexible}>
                <Input
                  placeholder="Número de Cédula"
                  value={cedula}
                  onChangeText={(val) => manejarCambioCedula(val)}
                  keyboardType="numeric"
                  error={errorCedula}
                  aviso={verificandoCedula ? 'Verificando...' : cedulaDisponible && cedula ? '✓ Disponible' : null}
                  regla="Obligatorio si posee cédula. 4 a 12 dígitos"
                  maxLength={12}
                  mostrarContador={false}
                />
              </View>
            </View>
          </>
        ) : (
          <View style={styles.avisoInfantil}>
            <Text style={styles.textoAvisoInfantil}>
              Inscripción infantil sin documento civil (RF-DEP-02). Podrá asignarse posteriormente al tramitar la cédula.
            </Text>
          </View>
        )}

        {/* Acción secundaria de cambio de estado dentro del modal de edición */}
        {modoEdicionAtleta && atletaSeleccionado && (
          <View style={styles.zonaEstadoEdicion}>
            <Text style={styles.etiquetaZonaEstado}>Estado del Atleta en la Academia</Text>
            <Button
              titulo={atletaSeleccionado.estado === 'activo' ? 'Inactivar Atleta' : 'Reactivar Atleta'}
              variante="outline"
              onPress={() => {
                setModalAtletaVisible(false);
                solicitarCambioEstado(atletaSeleccionado);
              }}
            />
          </View>
        )}
      </FormModal>

      {/* ================= MODAL FICHA MÉDICA SATÉLITE (RF-DEP-03) ================= */}
      <FormModal
        visible={modalFichaVisible}
        titulo="Ficha Médica Satélite"
        subtitulo={
          atletaFicha
            ? `${atletaFicha.nombre} ${atletaFicha.apellido} • Historial clínico`
            : 'Historial clínico'
        }
        textoGuardar="Guardar Ficha"
        cargando={guardando}
        deshabilitadoGuardar={Boolean(errorContactoEmergencia || errorNumeroEmergencia)}
        onGuardar={manejarGuardarFichaMedica}
        onCerrar={() => setModalFichaVisible(false)}
      >
        <View style={styles.campoSelector}>
          <Text style={styles.etiquetaCampo}>Grupo Sanguíneo</Text>
          <Select
            valor={grupoSanguineo}
            opciones={OPCIONES_GRUPO_SANGUINEO}
            onSeleccionar={setGrupoSanguineo}
            tituloModal="Seleccionar Grupo Sanguíneo"
          />
        </View>

        <Input
          label="Alergias Conocidas"
          placeholder="Ej. Penicilina, polen, picaduras de abejas..."
          value={alergias}
          onChangeText={setAlergias}
          regla="Opcional. Máximo 200 caracteres"
          maxLength={200}
          mostrarContador={true}
        />

        <Input
          label="Condición Médica o Diagnóstico"
          placeholder="Ej. Asma bronquial leve controlada, uso de inhalador..."
          value={condicionMedica}
          onChangeText={setCondicionMedica}
          regla="Opcional. Máximo 200 caracteres"
          maxLength={200}
          mostrarContador={true}
        />

        <Input
          label="Contacto de Emergencia (Nombre Completo)"
          placeholder="Ej. Mariana Morales (Madre)"
          value={contactoEmergencia}
          onChangeText={manejarCambioContactoEmergencia}
          error={errorContactoEmergencia}
          regla="Opcional. Mínimo 2 caracteres si se ingresa"
          maxLength={100}
          mostrarContador={true}
        />

        <View style={styles.filaCabeceraCompuesta}>
          <Text style={styles.etiquetaCampo}>Teléfono de Emergencia</Text>
          <Text style={styles.contadorCompuesto}>
            {numeroEmergencia ? numeroEmergencia.length : 0}/7
          </Text>
        </View>
        <View style={styles.filaCedulaCompuesta}>
          <Select
            valor={prefijoEmergencia}
            opciones={OPCIONES_PREFIJO_TELEFONO}
            onSeleccionar={setPrefijoEmergencia}
            tituloModal="Prefijo Telefónico"
            anchoBoton={88}
          />
          <View style={styles.inputCedulaFlexible}>
            <Input
              placeholder="7 dígitos (Ej. 1234567)"
              value={numeroEmergencia}
              onChangeText={manejarCambioNumeroEmergencia}
              error={errorNumeroEmergencia}
              regla="Opcional. 7 dígitos exactos"
              keyboardType="numeric"
              maxLength={7}
              mostrarContador={false}
            />
          </View>
        </View>

        <View style={styles.campoFecha}>
          <Text style={styles.etiquetaCampo}>Fecha del Certificado Médico</Text>
          <TouchableOpacity
            style={styles.botonFechaInput}
            onPress={() => {
              setCampoFechaDestino('certificado');
              setCalendarioVisible(true);
            }}
            activeOpacity={0.8}
          >
            <IconoCalendario size={18} color={COLORS.brandPrimary} />
            <Text style={[styles.textoFechaInput, !fechaCertificado && styles.textoFechaPlaceholder]}>
              {fechaCertificado || 'Seleccionar fecha de expedición...'}
            </Text>
          </TouchableOpacity>
          <Text style={styles.textoReglaCampo}>Opcional. Fecha de emisión del certificado</Text>
        </View>
      </FormModal>

      {/* ================= MODAL CALENDARIO ================= */}
      <CalendarPickerModal
        visible={calendarioVisible}
        fechaSeleccionada={campoFechaDestino === 'nacimiento' ? fechaNacimiento : fechaCertificado}
        titulo={campoFechaDestino === 'nacimiento' ? 'Fecha de Nacimiento' : 'Fecha del Certificado Médico'}
        anioMinimo={campoFechaDestino === 'nacimiento' ? rangoCalendarioNacimiento.anioMinimo : 2020}
        anioMaximo={campoFechaDestino === 'nacimiento' ? rangoCalendarioNacimiento.anioMaximo : new Date().getFullYear() + 1}
        fechaMaxima={campoFechaDestino === 'nacimiento' ? rangoCalendarioNacimiento.fechaMaxima : null}
        anioInicialDefecto={campoFechaDestino === 'nacimiento' ? rangoCalendarioNacimiento.anioInicialDefecto : null}
        onConfirmar={(fecha) => {
          if (campoFechaDestino === 'nacimiento') {
            manejarCambioFechaNacimiento(fecha);
          } else {
            setFechaCertificado(fecha);
          }
          setCalendarioVisible(false);
        }}
        onCancelar={() => setCalendarioVisible(false)}
        permitirLimpiar={campoFechaDestino === 'certificado'}
      />

      {/* ================= BOTTOM SHEET CONFIRMACIÓN ================= */}
      <ConfirmBottomSheet
        visible={sheetConfirmVisible}
        titulo={
          accionConfirmar?.tipo === 'eliminar'
            ? '¿Retirar Atleta del Sistema?'
            : accionConfirmar?.atleta?.estado === 'activo'
            ? '¿Inactivar Atleta?'
            : '¿Activar Atleta?'
        }
        mensaje={
          accionConfirmar?.tipo === 'eliminar'
            ? `Se registrará la baja deportiva de ${accionConfirmar?.atleta?.nombre} ${accionConfirmar?.atleta?.apellido} de forma auditable (borrado lógico).`
            : `El atleta pasará a estar ${
                accionConfirmar?.atleta?.estado === 'activo' ? 'inactivo' : 'activo'
              } en la academia.`
        }
        textoConfirmar={
          accionConfirmar?.tipo === 'eliminar'
            ? 'Retirar Atleta'
            : accionConfirmar?.atleta?.estado === 'activo'
            ? 'Inactivar'
            : 'Activar'
        }
        esDestructivo={
          accionConfirmar?.tipo === 'eliminar' || accionConfirmar?.atleta?.estado === 'activo'
        }
        cargando={guardando}
        onConfirmar={ejecutarAccionConfirmada}
        onCancelar={() => {
          setSheetConfirmVisible(false);
          setAccionConfirmar(null);
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  listaContenido: {
    padding: SPACING.base,
    paddingBottom: 130,
    gap: SPACING.md,
  },
  filaMetricas: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  campoFecha: {
    marginBottom: SPACING.base,
  },
  etiquetaCampo: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  botonFechaInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.md,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
  },
  botonFechaError: {
    borderColor: COLORS.borderError,
  },
  textoErrorCampo: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },
  textoReglaCampo: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },
  textoFechaInput: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  textoFechaPlaceholder: {
    color: COLORS.textMuted,
  },
  campoSelector: {
    marginBottom: SPACING.base,
  },
  filaCabeceraCompuesta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  contadorCompuesto: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  filaCedulaCompuesta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  inputCedulaFlexible: {
    flex: 1,
  },
  avisoInfantil: {
    backgroundColor: COLORS.brandPrimarySoft,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.base,
  },
  textoAvisoInfantil: {
    ...TYPOGRAPHY.caption,
    color: COLORS.brandPrimary,
    lineHeight: 17,
  },
  zonaEstadoEdicion: {
    marginTop: SPACING.xs,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  etiquetaZonaEstado: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
});
