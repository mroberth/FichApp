// src/screens/PersonalScreen.js
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
} from 'react-native';
import { COLORS, SPACING } from '../theme/tokens';
import { Input } from '../components/Input';
import { Toast } from '../components/Toast';
import { ConfirmBottomSheet } from '../components/ConfirmBottomSheet';
import { Select } from '../components/Select';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { DataCard } from '../components/DataCard';
import { StateView } from '../components/StateView';
import { FloatingActionButton } from '../components/FloatingActionButton';
import { FormModal } from '../components/FormModal';
import { useUsuarios } from '../hooks/useUsuarios';
import { usuarioService } from '../services/usuarioService';
import {
  validarNombreUsuario,
  validarNombrePersona,
  validarCedula,
  validarCorreo,
  sanitizarSoloTexto,
  sanitizarSoloNumeros,
  sanitizarNombreUsuario,
  PREFIJOS_TELEFONO_VE,
  separarTelefonoVE,
  validarNumeroTelefonoVE,
} from '../utils/validators';

const OPCIONES_TIPO_CEDULA = [
  { valor: 'V', etiqueta: 'V — Venezolano', etiquetaCorta: 'V' },
  { valor: 'E', etiqueta: 'E — Extranjero', etiquetaCorta: 'E' },
  { valor: 'P', etiqueta: 'P — Pasaporte', etiquetaCorta: 'P' },
  { valor: 'J', etiqueta: 'J — Jurídico', etiquetaCorta: 'J' },
];

const OPCIONES_ROL = [
  { valor: 'entrenador', etiqueta: 'Entrenador', etiquetaCorta: 'Entrenador' },
  { valor: 'administrador', etiqueta: 'Administrador', etiquetaCorta: 'Administrador' },
];

const FILTROS_ROL = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'entrenador', etiqueta: 'Entrenadores' },
  { id: 'administrador', etiqueta: 'Administradores' },
];

const OPCIONES_PREFIJO_TELEFONO = PREFIJOS_TELEFONO_VE.map((pref) => ({
  valor: pref,
  etiqueta: `${pref} — ${
    pref === '0412' || pref === '0422' ? 'Digitel' : pref === '0414' || pref === '0424' ? 'Movistar' : 'Movilnet'
  }`,
  etiquetaCorta: pref,
}));

export const PersonalScreen = React.memo(({
  usuarioActual,
  onVolver,
  onUsuarioActualizado,
  onCerrarSesion,
}) => {
  const {
    usuarios,
    cargando,
    guardando,
    error,
    filtroRol,
    setFiltroRol,
    cargarUsuarios,
    crearUsuario,
    actualizarUsuario,
    cambiarEstado,
    limpiarError,
  } = useUsuarios();

  // Estados de Toast
  const [toast, setToast] = useState({ visible: false, mensaje: '', tipo: 'success' });
  const mostrarToast = (mensaje, tipo = 'success') => {
    setToast({ visible: true, mensaje, tipo });
  };

  // Estados de ConfirmBottomSheet
  const [sheetConfirmar, setSheetConfirmar] = useState({
    visible: false,
    usuario: null,
    accion: 'desactivar',
  });

  // Estados de modales
  const [modalCrearVisible, setModalCrearVisible] = useState(false);
  const [modalEditarVisible, setModalEditarVisible] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);

  // Formulario de creación: Valores
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoApellido, setNuevoApellido] = useState('');
  const [nuevoTipoCedula, setNuevoTipoCedula] = useState('V');
  const [nuevaCedula, setNuevaCedula] = useState('');
  const [nuevoUsuario, setNuevoUsuario] = useState('');
  const [nuevaClave, setNuevaClave] = useState('');
  const [nuevoRol, setNuevoRol] = useState('entrenador');
  const [nuevoCorreo, setNuevoCorreo] = useState('');
  const [nuevoPrefijoTelefono, setNuevoPrefijoTelefono] = useState('0412');
  const [nuevoNumeroTelefono, setNuevoNumeroTelefono] = useState('');

  // Formulario de creación: Errores y Avisos reactivos
  const [errorNombre, setErrorNombre] = useState(null);
  const [errorApellido, setErrorApellido] = useState(null);
  const [errorCedula, setErrorCedula] = useState(null);
  const [avisoCedula, setAvisoCedula] = useState(null);
  const [errorUsuario, setErrorUsuario] = useState(null);
  const [avisoUsuario, setAvisoUsuario] = useState(null);
  const [errorClave, setErrorClave] = useState(null);
  const [avisoClave, setAvisoClave] = useState(null);
  const [errorCorreo, setErrorCorreo] = useState(null);
  const [avisoCorreo, setAvisoCorreo] = useState(null);
  const [errorTelefono, setErrorTelefono] = useState(null);
  const [avisoTelefono, setAvisoTelefono] = useState(null);
  const [errorFormularioGeneral, setErrorFormularioGeneral] = useState(null);

  // Indicadores de verificación asíncrona (Creación)
  const [verificandoUsuario, setVerificandoUsuario] = useState(false);
  const [verificandoCedula, setVerificandoCedula] = useState(false);
  const [verificandoCorreo, setVerificandoCorreo] = useState(false);
  const [verificandoTelefono, setVerificandoTelefono] = useState(false);

  // Timers para Debounce (Creación)
  const timerDebounceUsuario = useRef(null);
  const timerDebounceCedula = useRef(null);
  const timerDebounceCorreo = useRef(null);
  const timerDebounceTelefono = useRef(null);

  // Formulario de edición
  const [editNombre, setEditNombre] = useState('');
  const [editApellido, setEditApellido] = useState('');
  const [editRol, setEditRol] = useState('entrenador');
  const [editCorreo, setEditCorreo] = useState('');
  const [editPrefijoTelefono, setEditPrefijoTelefono] = useState('0412');
  const [editNumeroTelefono, setEditNumeroTelefono] = useState('');
  const [errorEditNombre, setErrorEditNombre] = useState(null);
  const [errorEditApellido, setErrorEditApellido] = useState(null);
  const [errorEditCorreo, setErrorEditCorreo] = useState(null);
  const [avisoEditCorreo, setAvisoEditCorreo] = useState(null);
  const [errorEditTelefono, setErrorEditTelefono] = useState(null);
  const [avisoEditTelefono, setAvisoEditTelefono] = useState(null);
  const [verificandoEditCorreo, setVerificandoEditCorreo] = useState(false);
  const [verificandoEditTelefono, setVerificandoEditTelefono] = useState(false);
  const [errorEditGeneral, setErrorEditGeneral] = useState(null);

  // Timers para Debounce (Edición)
  const timerDebounceEditCorreo = useRef(null);
  const timerDebounceEditTelefono = useRef(null);

  // Limpiar timers al desmontar
  useEffect(() => {
    return () => {
      if (timerDebounceUsuario.current) clearTimeout(timerDebounceUsuario.current);
      if (timerDebounceCedula.current) clearTimeout(timerDebounceCedula.current);
      if (timerDebounceCorreo.current) clearTimeout(timerDebounceCorreo.current);
      if (timerDebounceTelefono.current) clearTimeout(timerDebounceTelefono.current);
      if (timerDebounceEditCorreo.current) clearTimeout(timerDebounceEditCorreo.current);
      if (timerDebounceEditTelefono.current) clearTimeout(timerDebounceEditTelefono.current);
    };
  }, []);

  const abrirModalCrear = () => {
    limpiarError();
    setNuevoNombre('');
    setNuevoApellido('');
    setNuevoTipoCedula('V');
    setNuevaCedula('');
    setNuevoUsuario('');
    setNuevaClave('');
    setNuevoRol('entrenador');
    setNuevoCorreo('');
    setNuevoPrefijoTelefono('0412');
    setNuevoNumeroTelefono('');

    setErrorNombre(null);
    setErrorApellido(null);
    setErrorCedula(null);
    setAvisoCedula(null);
    setErrorUsuario(null);
    setAvisoUsuario(null);
    setErrorClave(null);
    setAvisoClave(null);
    setErrorCorreo(null);
    setAvisoCorreo(null);
    setErrorTelefono(null);
    setAvisoTelefono(null);
    setErrorFormularioGeneral(null);

    setModalCrearVisible(true);
  };

  const abrirModalEditar = (u) => {
    limpiarError();
    setUsuarioSeleccionado(u);
    setEditNombre(u.nombre || '');
    setEditApellido(u.apellido || '');
    setEditRol(u.rol_codigo || 'entrenador');
    setEditCorreo(u.correo || '');

    const { prefijo, numero } = separarTelefonoVE(u.telefono || '');
    setEditPrefijoTelefono(prefijo);
    setEditNumeroTelefono(numero);

    setErrorEditNombre(null);
    setErrorEditApellido(null);
    setErrorEditCorreo(null);
    setAvisoEditCorreo(null);
    setErrorEditTelefono(null);
    setAvisoEditTelefono(null);
    setErrorEditGeneral(null);

    setModalEditarVisible(true);
  };

  // ================= SANITIZACIÓN Y VALIDACIÓN REACTIVA =================

  const manejarCambioNombre = (texto) => {
    const sanitizado = sanitizarSoloTexto(texto);
    setNuevoNombre(sanitizado);
    const res = validarNombrePersona(sanitizado, 'El nombre', true);
    setErrorNombre(res.valido ? null : res.mensaje);
  };

  const manejarCambioApellido = (texto) => {
    const sanitizado = sanitizarSoloTexto(texto);
    setNuevoApellido(sanitizado);
    const res = validarNombrePersona(sanitizado, 'El apellido', true);
    setErrorApellido(res.valido ? null : res.mensaje);
  };

  const manejarCambioCedula = (texto, tipo = nuevoTipoCedula) => {
    const sanitizado = sanitizarSoloNumeros(texto);
    setNuevaCedula(sanitizado);
    setAvisoCedula(null);

    const res = validarCedula(sanitizado);
    if (!res.valido) {
      setErrorCedula(res.mensaje);
      return;
    }

    setErrorCedula(null);

    // Verificación asíncrona con Debounce (400ms)
    if (timerDebounceCedula.current) clearTimeout(timerDebounceCedula.current);

    setVerificandoCedula(true);
    timerDebounceCedula.current = setTimeout(async () => {
      try {
        const resp = await usuarioService.verificarDisponibilidad({
          tipoCedula: tipo,
          cedula: sanitizado,
        });

        if (resp && resp.cedula_disponible === false) {
          setErrorCedula('Cédula ya registrada en la academia.');
          setAvisoCedula(null);
        } else if (resp && resp.cedula_disponible === true) {
          setErrorCedula(null);
          setAvisoCedula('✓ Cédula disponible');
        }
      } catch {
        // En caso de fallo de red silencioso
      } finally {
        setVerificandoCedula(false);
      }
    }, 400);
  };

  const manejarCambioTipoCedula = (tipo) => {
    setNuevoTipoCedula(tipo);
    if (nuevaCedula.trim()) {
      manejarCambioCedula(nuevaCedula, tipo);
    }
  };

  const manejarCambioUsuario = (texto) => {
    const sanitizado = sanitizarNombreUsuario(texto);
    setNuevoUsuario(sanitizado);
    setAvisoUsuario(null);

    const res = validarNombreUsuario(sanitizado);
    if (!res.valido) {
      setErrorUsuario(res.mensaje);
      return;
    }

    setErrorUsuario(null);

    // Verificación asíncrona con Debounce (400ms)
    if (timerDebounceUsuario.current) clearTimeout(timerDebounceUsuario.current);

    setVerificandoUsuario(true);
    timerDebounceUsuario.current = setTimeout(async () => {
      try {
        const resp = await usuarioService.verificarDisponibilidad({
          nombreUsuario: sanitizado,
        });

        if (resp && resp.nombre_usuario_disponible === false) {
          setErrorUsuario('Nombre de usuario ya en uso.');
          setAvisoUsuario(null);
        } else if (resp && resp.nombre_usuario_disponible === true) {
          setErrorUsuario(null);
          setAvisoUsuario('✓ Usuario disponible');
        }
      } catch {
        // Silencioso ante timeout
      } finally {
        setVerificandoUsuario(false);
      }
    }, 400);
  };

  const manejarCambioClave = (texto) => {
    setNuevaClave(texto);
    if (texto.length === 0) {
      setErrorClave('La contraseña es obligatoria.');
      setAvisoClave(null);
      return;
    }

    if (texto.length < 8) {
      setErrorClave(`Mínimo 8 caracteres (actual: ${texto.length}).`);
      setAvisoClave(null);
      return;
    }

    setErrorClave(null);

    const tieneMayuscula = /[A-Z]/.test(texto);
    const tieneNumero = /[0-9]/.test(texto);
    if (!tieneMayuscula || !tieneNumero) {
      setAvisoClave('Sugerencia: Añade mayúsculas y números.');
    } else {
      setAvisoClave(null);
    }
  };

  const manejarCambioCorreo = (texto) => {
    setNuevoCorreo(texto);
    setAvisoCorreo(null);

    if (!texto.trim()) {
      setErrorCorreo(null);
      if (timerDebounceCorreo.current) clearTimeout(timerDebounceCorreo.current);
      setVerificandoCorreo(false);
      return;
    }

    const res = validarCorreo(texto);
    if (!res.valido) {
      setErrorCorreo(res.mensaje);
      if (timerDebounceCorreo.current) clearTimeout(timerDebounceCorreo.current);
      setVerificandoCorreo(false);
      return;
    }

    setErrorCorreo(null);

    if (timerDebounceCorreo.current) clearTimeout(timerDebounceCorreo.current);
    setVerificandoCorreo(true);
    timerDebounceCorreo.current = setTimeout(async () => {
      try {
        const resp = await usuarioService.verificarDisponibilidad({
          correo: texto.trim().toLowerCase(),
        });
        if (resp && resp.correo_disponible === false) {
          setErrorCorreo('Correo ya registrado en la academia.');
          setAvisoCorreo(null);
        } else if (resp && resp.correo_disponible === true) {
          setErrorCorreo(null);
          setAvisoCorreo('✓ Correo disponible');
        }
      } catch {
      } finally {
        setVerificandoCorreo(false);
      }
    }, 400);
  };

  const verificarTelefonoDisponibilidadAsync = (prefijo, numero) => {
    if (timerDebounceTelefono.current) clearTimeout(timerDebounceTelefono.current);
    if (!numero.trim()) {
      setErrorTelefono(null);
      setAvisoTelefono(null);
      setVerificandoTelefono(false);
      return;
    }

    const res = validarNumeroTelefonoVE(numero);
    if (!res.valido) {
      setErrorTelefono(res.mensaje);
      setAvisoTelefono(null);
      setVerificandoTelefono(false);
      return;
    }

    setErrorTelefono(null);
    setVerificandoTelefono(true);
    timerDebounceTelefono.current = setTimeout(async () => {
      try {
        const telefonoCompleto = `${prefijo}${numero.trim()}`;
        const resp = await usuarioService.verificarDisponibilidad({
          telefono: telefonoCompleto,
        });
        if (resp && resp.telefono_disponible === false) {
          setErrorTelefono('Teléfono ya registrado en la academia.');
          setAvisoTelefono(null);
        } else if (resp && resp.telefono_disponible === true) {
          setErrorTelefono(null);
          setAvisoTelefono('✓ Teléfono disponible');
        }
      } catch {
      } finally {
        setVerificandoTelefono(false);
      }
    }, 400);
  };

  const manejarCambioPrefijoTelefono = (prefijo) => {
    setNuevoPrefijoTelefono(prefijo);
    if (nuevoNumeroTelefono.trim()) {
      verificarTelefonoDisponibilidadAsync(prefijo, nuevoNumeroTelefono);
    }
  };

  const manejarCambioNumeroTelefono = (texto) => {
    const sanitizado = sanitizarSoloNumeros(texto);
    setNuevoNumeroTelefono(sanitizado);
    verificarTelefonoDisponibilidadAsync(nuevoPrefijoTelefono, sanitizado);
  };

  const formularioEsValido =
    nuevoNombre.trim().length >= 2 &&
    nuevoApellido.trim().length >= 2 &&
    Boolean(nuevaCedula.trim()) &&
    Boolean(nuevoUsuario.trim()) &&
    nuevaClave.length >= 8 &&
    !errorNombre &&
    !errorApellido &&
    !errorCedula &&
    !errorUsuario &&
    !errorClave &&
    !errorCorreo &&
    !errorTelefono &&
    !verificandoUsuario &&
    !verificandoCedula &&
    !verificandoCorreo &&
    !verificandoTelefono;

  const manejarCrear = async () => {
    setErrorFormularioGeneral(null);

    if (!formularioEsValido) {
      setErrorFormularioGeneral('Verifica los campos obligatorios antes de continuar.');
      return;
    }

    const telefonoCompleto = nuevoNumeroTelefono.trim()
      ? `${nuevoPrefijoTelefono}${nuevoNumeroTelefono.trim()}`
      : null;

    const res = await crearUsuario({
      nombre: nuevoNombre.trim(),
      apellido: nuevoApellido.trim(),
      tipoCedula: nuevoTipoCedula,
      cedula: nuevaCedula.trim(),
      nombreUsuario: nuevoUsuario.trim().toLowerCase(),
      clave: nuevaClave,
      rol: nuevoRol,
      correo: nuevoCorreo.trim() || null,
      telefono: telefonoCompleto,
    });

    if (res.exito) {
      setModalCrearVisible(false);
      mostrarToast(`Usuario @${nuevoUsuario} registrado exitosamente.`, 'success');
    } else {
      setErrorFormularioGeneral(res.error);
    }
  };

  // Edición
  const manejarCambioEditNombre = (texto) => {
    const sanitizado = sanitizarSoloTexto(texto);
    setEditNombre(sanitizado);
    const res = validarNombrePersona(sanitizado, 'El nombre', true);
    setErrorEditNombre(res.valido ? null : res.mensaje);
  };

  const manejarCambioEditApellido = (texto) => {
    const sanitizado = sanitizarSoloTexto(texto);
    setEditApellido(sanitizado);
    const res = validarNombrePersona(sanitizado, 'El apellido', true);
    setErrorEditApellido(res.valido ? null : res.mensaje);
  };

  const manejarCambioEditCorreo = (texto) => {
    setEditCorreo(texto);
    setAvisoEditCorreo(null);

    if (!texto.trim()) {
      setErrorEditCorreo(null);
      if (timerDebounceEditCorreo.current) clearTimeout(timerDebounceEditCorreo.current);
      setVerificandoEditCorreo(false);
      return;
    }

    const res = validarCorreo(texto);
    if (!res.valido) {
      setErrorEditCorreo(res.mensaje);
      if (timerDebounceEditCorreo.current) clearTimeout(timerDebounceEditCorreo.current);
      setVerificandoEditCorreo(false);
      return;
    }

    setErrorEditCorreo(null);

    if (timerDebounceEditCorreo.current) clearTimeout(timerDebounceEditCorreo.current);
    setVerificandoEditCorreo(true);
    timerDebounceEditCorreo.current = setTimeout(async () => {
      try {
        const resp = await usuarioService.verificarDisponibilidad({
          correo: texto.trim().toLowerCase(),
          excluirId: usuarioSeleccionado?.id,
        });
        if (resp && resp.correo_disponible === false) {
          setErrorEditCorreo('Correo ya registrado en la academia.');
          setAvisoEditCorreo(null);
        } else if (resp && resp.correo_disponible === true) {
          setErrorEditCorreo(null);
          setAvisoEditCorreo('✓ Correo disponible');
        }
      } catch {
      } finally {
        setVerificandoEditCorreo(false);
      }
    }, 400);
  };

  const verificarEditTelefonoDisponibilidadAsync = (prefijo, numero) => {
    if (timerDebounceEditTelefono.current) clearTimeout(timerDebounceEditTelefono.current);
    if (!numero.trim()) {
      setErrorEditTelefono(null);
      setAvisoEditTelefono(null);
      setVerificandoEditTelefono(false);
      return;
    }

    const res = validarNumeroTelefonoVE(numero);
    if (!res.valido) {
      setErrorEditTelefono(res.mensaje);
      setAvisoEditTelefono(null);
      setVerificandoEditTelefono(false);
      return;
    }

    setErrorEditTelefono(null);
    setVerificandoEditTelefono(true);
    timerDebounceEditTelefono.current = setTimeout(async () => {
      try {
        const telefonoCompleto = `${prefijo}${numero.trim()}`;
        const resp = await usuarioService.verificarDisponibilidad({
          telefono: telefonoCompleto,
          excluirId: usuarioSeleccionado?.id,
        });
        if (resp && resp.telefono_disponible === false) {
          setErrorEditTelefono('Teléfono ya registrado en la academia.');
          setAvisoEditTelefono(null);
        } else if (resp && resp.telefono_disponible === true) {
          setErrorEditTelefono(null);
          setAvisoEditTelefono('✓ Teléfono disponible');
        }
      } catch {
      } finally {
        setVerificandoEditTelefono(false);
      }
    }, 400);
  };

  const manejarCambioEditPrefijoTelefono = (prefijo) => {
    setEditPrefijoTelefono(prefijo);
    if (editNumeroTelefono.trim()) {
      verificarEditTelefonoDisponibilidadAsync(prefijo, editNumeroTelefono);
    }
  };

  const manejarCambioEditNumeroTelefono = (texto) => {
    const sanitizado = sanitizarSoloNumeros(texto);
    setEditNumeroTelefono(sanitizado);
    verificarEditTelefonoDisponibilidadAsync(editPrefijoTelefono, sanitizado);
  };

  const formularioEditEsValido =
    editNombre.trim().length >= 2 &&
    editApellido.trim().length >= 2 &&
    !errorEditNombre &&
    !errorEditApellido &&
    !errorEditCorreo &&
    !errorEditTelefono &&
    !verificandoEditCorreo &&
    !verificandoEditTelefono;

  const manejarEditar = async () => {
    setErrorEditGeneral(null);

    if (!formularioEditEsValido) {
      setErrorEditGeneral('Verifica los campos requeridos antes de guardar.');
      return;
    }

    const telefonoCompleto = editNumeroTelefono.trim()
      ? `${editPrefijoTelefono}${editNumeroTelefono.trim()}`
      : null;

    const res = await actualizarUsuario(usuarioSeleccionado.id, {
      nombre: editNombre.trim(),
      apellido: editApellido.trim(),
      rol: editRol,
      correo: editCorreo.trim() || null,
      telefono: telefonoCompleto,
    });

    if (res.exito) {
      setModalEditarVisible(false);
      mostrarToast(`Datos de @${usuarioSeleccionado.nombre_usuario} actualizados.`, 'success');

      // Si el usuario editado es el mismo que tiene sesión activa, actualizar estado local y SecureStore
      if (usuarioSeleccionado.id === usuarioActual?.id && onUsuarioActualizado) {
        onUsuarioActualizado({
          nombre: editNombre.trim(),
          apellido: editApellido.trim(),
          correo: editCorreo.trim() || null,
          telefono: telefonoCompleto,
          rol: editRol,
        });
      }
    } else {
      setErrorEditGeneral(res.error);
    }
  };

  // Bottom Sheet Confirmación
  const abrirConfirmacionEstado = (u) => {
    const esActivo = u.estado === 'activo';
    setSheetConfirmar({
      visible: true,
      usuario: u,
      accion: esActivo ? 'desactivar' : 'activar',
    });
  };

  const ejecutarCambioEstado = async () => {
    const { usuario, accion } = sheetConfirmar;
    if (!usuario) return;

    const nuevoEstado = accion === 'desactivar' ? 'inactivo' : 'activo';
    const res = await cambiarEstado(usuario.id, nuevoEstado);

    setSheetConfirmar({ visible: false, usuario: null, accion: 'desactivar' });

    if (res.exito) {
      mostrarToast(
        `Usuario @${usuario.nombre_usuario} ${
          nuevoEstado === 'activo' ? 'activado' : 'desactivado'
        } correctamente.`,
        'success'
      );
    } else {
      mostrarToast(res.error || 'No se pudo cambiar el estado del usuario.', 'error');
    }
  };

  // Tarjeta de Personal Estandarizada (DataCard)
  const renderTarjetaUsuario = ({ item }) => {
    const esMismoUsuario = item.id === usuarioActual?.id;
    const esAdmin = item.rol_codigo === 'administrador';
    const esActivo = item.estado === 'activo';
    const iniciales = `${item.nombre?.charAt(0) || ''}${item.apellido?.charAt(0) || ''}`.toUpperCase();

    const detalles = [
      { etiqueta: 'CI', valor: `${item.tipo_cedula}-${item.cedula}` },
    ];
    if (item.telefono) {
      detalles.push({ etiqueta: 'Tel', valor: item.telefono });
    }

    const acciones = [
      {
        titulo: 'Editar',
        variante: 'outline',
        icono: 'editar',
        onPress: () => abrirModalEditar(item),
      },
    ];
    if (!esMismoUsuario) {
      acciones.push({
        titulo: esActivo ? 'Desactivar' : 'Activar',
        variante: esActivo ? 'dangerSoft' : 'successSoft',
        onPress: () => abrirConfirmacionEstado(item),
        deshabilitado: guardando,
      });
    }

    return (
      <DataCard
        avatarTexto={iniciales}
        titulo={`${item.nombre} ${item.apellido}`}
        etiquetaTitulo={esMismoUsuario ? '(Tú)' : null}
        subtitulo={`@${item.nombre_usuario}`}
        badgeEstado={{
          texto: esActivo ? 'Activo' : 'Inactivo',
          variante: esActivo ? 'success' : 'danger',
          onPress: !esMismoUsuario ? () => abrirConfirmacionEstado(item) : null,
        }}
        badgesSecundarios={[
          {
            texto: esAdmin ? 'Admin' : 'Entrenador',
            variante: esAdmin ? 'primary' : 'neutral',
          },
        ]}
        detalles={detalles}
        acciones={acciones}
      />
    );
  };

  return (
    <View style={styles.pantalla}>
      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        tipo={toast.tipo}
        onCerrar={() => setToast((prev) => ({ ...prev, visible: false }))}
      />

      <ScreenHeader
        variante="compact"
        titulo="Personal & Accesos"
        subtitulo={usuarioActual?.academia_nombre || 'Obelisco FC'}
        onVolver={onVolver}
        onCerrarSesion={onCerrarSesion}
      />

      <SearchFilterBar
        filtrosPildora={FILTROS_ROL}
        filtroActivo={filtroRol}
        onSeleccionarFiltro={setFiltroRol}
      />

      {/* Listado de Personal */}
      {cargando && usuarios.length === 0 ? (
        <StateView tipo="loading" titulo="Cargando nómina..." />
      ) : (
        <FlatList
          data={usuarios}
          keyExtractor={(item) => item.id}
          renderItem={renderTarjetaUsuario}
          contentContainerStyle={styles.listaContenido}
          refreshControl={
            <RefreshControl
              refreshing={cargando}
              onRefresh={() => cargarUsuarios({}, true)}
              colors={[COLORS.brandPrimary]}
            />
          }
          ListEmptyComponent={
            <StateView
              tipo="empty"
              titulo="Sin miembros registrados"
              mensaje="No se encontraron usuarios en la academia para el filtro seleccionado."
            />
          }
        />
      )}

      <FloatingActionButton
        onPress={abrirModalCrear}
        accessibilityLabel="Registrar nuevo miembro"
      />

      <ConfirmBottomSheet
        visible={sheetConfirmar.visible}
        titulo={
          sheetConfirmar.accion === 'desactivar'
            ? '¿Desactivar acceso al sistema?'
            : '¿Reactivar acceso al sistema?'
        }
        mensaje={
          sheetConfirmar.accion === 'desactivar'
            ? `Al desactivar a @${sheetConfirmar.usuario?.nombre_usuario}, todas sus sesiones activas serán cerradas y no podrá ingresar hasta ser reactivado.`
            : `El usuario @${sheetConfirmar.usuario?.nombre_usuario} podrá volver a ingresar a la aplicación móvil con sus credenciales habituales.`
        }
        textoConfirmar={
          sheetConfirmar.accion === 'desactivar' ? 'Desactivar Cuenta' : 'Activar Cuenta'
        }
        esDestructivo={sheetConfirmar.accion === 'desactivar'}
        cargando={guardando}
        onConfirmar={ejecutarCambioEstado}
        onCancelar={() =>
          setSheetConfirmar({ visible: false, usuario: null, accion: 'desactivar' })
        }
      />

      {/* Modal: Registrar Nuevo Miembro */}
      <FormModal
        visible={modalCrearVisible}
        titulo="Registrar Nuevo Personal"
        subtitulo="Credenciales de acceso y perfil dentro de la academia"
        textoGuardar={guardando ? 'Guardando...' : 'Registrar Miembro'}
        cargando={guardando}
        deshabilitadoGuardar={!formularioEsValido}
        errorGeneral={errorFormularioGeneral}
        onGuardar={manejarCrear}
        onCerrar={() => setModalCrearVisible(false)}
      >
        <Input
          label="Nombre *"
          placeholder="Ej. Roberto"
          value={nuevoNombre}
          onChangeText={manejarCambioNombre}
          error={errorNombre}
          regla="Obligatorio. Solo letras (mín. 2 caracteres)"
          maxLength={50}
          mostrarContador={true}
        />

        <Input
          label="Apellido *"
          placeholder="Ej. Gómez"
          value={nuevoApellido}
          onChangeText={manejarCambioApellido}
          error={errorApellido}
          regla="Obligatorio. Solo letras (mín. 2 caracteres)"
          maxLength={50}
          mostrarContador={true}
        />

        {/* Documento de Identidad con Selector */}
        <View style={styles.filaCabeceraCompuesta}>
          <Text style={styles.labelFormCompuesto}>Documento de Identidad *</Text>
          <Text style={styles.contadorCompuesto}>
            {nuevaCedula ? nuevaCedula.length : 0}/10
          </Text>
        </View>
        <View style={styles.filaCampoCompuesto}>
          <Select
            valor={nuevoTipoCedula}
            opciones={OPCIONES_TIPO_CEDULA}
            onSeleccionar={manejarCambioTipoCedula}
            tituloModal="Tipo de Documento"
            anchoBoton={78}
          />
          <View style={styles.inputCompuestoContenedor}>
            <Input
              placeholder="Número de cédula"
              value={nuevaCedula}
              onChangeText={(t) => manejarCambioCedula(t)}
              error={errorCedula}
              aviso={verificandoCedula ? 'Verificando...' : avisoCedula}
              regla="Obligatorio. 4 a 10 dígitos numéricos"
              keyboardType="numeric"
              maxLength={10}
              mostrarContador={false}
            />
          </View>
        </View>

        <Input
          label="Nombre de Usuario *"
          placeholder="usuario.login"
          value={nuevoUsuario}
          onChangeText={manejarCambioUsuario}
          error={errorUsuario}
          aviso={verificandoUsuario ? 'Verificando disponibilidad...' : avisoUsuario}
          regla="3 a 50 caracteres (a-z, 0-9, . _ -)"
          autoCapitalize="none"
          maxLength={50}
          mostrarContador={true}
        />

        <Input
          label="Contraseña Temporal *"
          placeholder="Mínimo 8 caracteres"
          value={nuevaClave}
          onChangeText={manejarCambioClave}
          error={errorClave}
          aviso={avisoClave}
          regla="Mínimo 8 caracteres (sugerido: mayúscula y número)"
          secureTextEntry={true}
          maxLength={50}
          mostrarContador={true}
        />

        <View style={styles.campoSelector}>
          <Text style={styles.labelForm}>Rol en la Academia *</Text>
          <Select
            valor={nuevoRol}
            opciones={OPCIONES_ROL}
            onSeleccionar={setNuevoRol}
            tituloModal="Rol en la Academia"
          />
        </View>

        <Input
          label="Correo Electrónico (Opcional)"
          placeholder="ejemplo@obeliscofc.com"
          value={nuevoCorreo}
          onChangeText={manejarCambioCorreo}
          error={errorCorreo}
          aviso={verificandoCorreo ? 'Verificando...' : avisoCorreo}
          regla="Opcional. Formato válido (usuario@dominio.com)"
          keyboardType="email-address"
          autoCapitalize="none"
          maxLength={150}
          mostrarContador={true}
        />

        {/* Teléfono Móvil con Selector de Prefijo */}
        <View style={styles.filaCabeceraCompuesta}>
          <Text style={styles.labelFormCompuesto}>Teléfono de Contacto (Opcional)</Text>
          <Text style={styles.contadorCompuesto}>
            {nuevoNumeroTelefono ? nuevoNumeroTelefono.length : 0}/7
          </Text>
        </View>
        <View style={styles.filaCampoCompuesto}>
          <Select
            valor={nuevoPrefijoTelefono}
            opciones={OPCIONES_PREFIJO_TELEFONO}
            onSeleccionar={manejarCambioPrefijoTelefono}
            tituloModal="Prefijo Telefónico"
            anchoBoton={98}
          />
          <View style={styles.inputCompuestoContenedor}>
            <Input
              placeholder="7 dígitos (Ej. 9298008)"
              value={nuevoNumeroTelefono}
              onChangeText={manejarCambioNumeroTelefono}
              error={errorTelefono}
              aviso={verificandoTelefono ? 'Verificando...' : avisoTelefono}
              regla="Opcional. 7 dígitos numéricos"
              keyboardType="numeric"
              maxLength={7}
              mostrarContador={false}
            />
          </View>
        </View>
      </FormModal>

      {/* Modal: Editar Miembro */}
      <FormModal
        visible={modalEditarVisible}
        titulo="Editar Datos de Personal"
        subtitulo={usuarioSeleccionado ? `@${usuarioSeleccionado.nombre_usuario}` : null}
        textoGuardar="Guardar Cambios"
        cargando={guardando}
        deshabilitadoGuardar={!formularioEditEsValido}
        errorGeneral={errorEditGeneral}
        onGuardar={manejarEditar}
        onCerrar={() => setModalEditarVisible(false)}
      >
        <Input
          label="Nombre *"
          value={editNombre}
          onChangeText={manejarCambioEditNombre}
          error={errorEditNombre}
          regla="Obligatorio. Solo letras (mín. 2 caracteres)"
          maxLength={50}
          mostrarContador={true}
        />

        <Input
          label="Apellido *"
          value={editApellido}
          onChangeText={manejarCambioEditApellido}
          error={errorEditApellido}
          regla="Obligatorio. Solo letras (mín. 2 caracteres)"
          maxLength={50}
          mostrarContador={true}
        />

        <View style={styles.campoSelector}>
          <Text style={styles.labelForm}>Rol en la Academia</Text>
          <Select
            valor={editRol}
            opciones={OPCIONES_ROL}
            onSeleccionar={setEditRol}
            tituloModal="Rol en la Academia"
          />
        </View>

        <Input
          label="Correo Electrónico"
          value={editCorreo}
          onChangeText={manejarCambioEditCorreo}
          error={errorEditCorreo}
          aviso={verificandoEditCorreo ? 'Verificando...' : avisoEditCorreo}
          regla="Opcional. Formato válido (usuario@dominio.com)"
          keyboardType="email-address"
          autoCapitalize="none"
          maxLength={150}
          mostrarContador={true}
        />

        {/* Teléfono Móvil con Selector de Prefijo en Edición */}
        <View style={styles.filaCabeceraCompuesta}>
          <Text style={styles.labelFormCompuesto}>Teléfono de Contacto</Text>
          <Text style={styles.contadorCompuesto}>
            {editNumeroTelefono ? editNumeroTelefono.length : 0}/7
          </Text>
        </View>
        <View style={styles.filaCampoCompuesto}>
          <Select
            valor={editPrefijoTelefono}
            opciones={OPCIONES_PREFIJO_TELEFONO}
            onSeleccionar={manejarCambioEditPrefijoTelefono}
            tituloModal="Prefijo Telefónico"
            anchoBoton={98}
          />
          <View style={styles.inputCompuestoContenedor}>
            <Input
              placeholder="7 dígitos (Ej. 9298008)"
              value={editNumeroTelefono}
              onChangeText={manejarCambioEditNumeroTelefono}
              error={errorEditTelefono}
              aviso={verificandoEditTelefono ? 'Verificando...' : avisoEditTelefono}
              regla="Opcional. 7 dígitos numéricos"
              keyboardType="numeric"
              maxLength={7}
              mostrarContador={false}
            />
          </View>
        </View>
      </FormModal>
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
  campoSelector: {
    marginBottom: SPACING.base,
  },
  labelForm: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  filaCabeceraCompuesta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  labelFormCompuesto: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  contadorCompuesto: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  filaCampoCompuesto: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'flex-start',
  },
  inputCompuestoContenedor: {
    flex: 1,
  },
});
