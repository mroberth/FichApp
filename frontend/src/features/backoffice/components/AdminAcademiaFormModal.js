import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { SPACING } from '../../../shared/theme/tokens';
import {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CLAVE,
  MAX_CORREO,
  MAX_NOMBRE,
  MAX_USUARIO,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_PREFIJO_VE,
  OPCIONES_TIPO_CEDULA,
  sanitizarAbonadoVe,
  sanitizarCedula,
  sanitizarNombreUsuario,
  sanitizarSoloTexto,
} from '../../usuarios/validators/usuarioValidator';
import { backofficeService } from '../services/backofficeService';
import { validarFormularioAdminAcademia } from '../validators/backofficeValidator';

const INICIAL = {
  nombre: '',
  apellido: '',
  tipoCedula: 'V',
  cedula: '',
  nombreUsuario: '',
  clave: '',
  correo: '',
  telefonoPrefijo: '0412',
  telefonoAbonado: '',
};

export function AdminAcademiaFormModal({
  visible,
  idAcademia,
  nombreAcademia = '',
  admin = null,
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const modoEdicion = Boolean(admin?.id);
  const [valores, setValores] = useState(INICIAL);
  const [tocados, setTocados] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [disponibilidad, setDisponibilidad] = useState({
    verificando: false,
    nombreUsuario: '',
    cedula: '',
    correo: '',
    telefono: '',
  });

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocados({});
    setDisponibilidad({
      verificando: false,
      nombreUsuario: '',
      cedula: '',
      correo: '',
      telefono: '',
    });

    if (admin?.id) {
      const tel = descomponerTelefonoVe(admin.telefono);
      setValores({
        nombre: admin.nombre || '',
        apellido: admin.apellido || '',
        tipoCedula: admin.tipo_cedula || 'V',
        cedula: admin.cedula || '',
        nombreUsuario: admin.nombre_usuario || '',
        clave: '',
        correo: admin.correo || '',
        telefonoPrefijo: tel.prefijo,
        telefonoAbonado: tel.abonado,
      });
    } else {
      setValores(INICIAL);
    }
  }, [visible, admin]);

  const validacion = useMemo(
    () => validarFormularioAdminAcademia(valores, { modoEdicion }),
    [valores, modoEdicion]
  );

  useEffect(() => {
    if (!visible || !idAcademia) {
      return undefined;
    }

    const params = {};
    if (!validacion.errores.nombreUsuario && valores.nombreUsuario.trim()) {
      params.nombreUsuario = valores.nombreUsuario.trim();
    }
    if (!validacion.errores.cedula && valores.cedula.trim()) {
      params.tipoCedula = valores.tipoCedula;
      params.cedula = valores.cedula.trim();
    }
    if (!validacion.errores.correo && valores.correo.trim()) {
      params.correo = valores.correo.trim().toLowerCase();
    }
    const telCompuesto = componerTelefonoVe(valores.telefonoPrefijo, valores.telefonoAbonado);
    if (!validacion.errores.telefonoAbonado && telCompuesto) {
      params.telefono = telCompuesto;
    }
    if (admin?.id) {
      params.excluirId = admin.id;
    }

    if (!params.nombreUsuario && !params.cedula && !params.correo && !params.telefono) {
      setDisponibilidad({
        verificando: false,
        nombreUsuario: '',
        cedula: '',
        correo: '',
        telefono: '',
      });
      return undefined;
    }

    let cancelado = false;
    setDisponibilidad((prev) => ({ ...prev, verificando: true }));

    const timer = setTimeout(async () => {
      try {
        const res = await backofficeService.verificarDisponibilidadAdmin(idAcademia, params);
        if (!cancelado) {
          setDisponibilidad({
            verificando: false,
            nombreUsuario:
              res?.nombre_usuario_disponible === false
                ? 'Este nombre de usuario ya está en uso en la plataforma.'
                : '',
            cedula:
              res?.cedula_disponible === false
                ? 'Esta cédula ya está registrada en esta academia.'
                : '',
            correo:
              res?.correo_disponible === false
                ? 'Este correo ya está registrado en esta academia.'
                : '',
            telefono:
              res?.telefono_disponible === false
                ? 'Este teléfono ya está registrado en esta academia.'
                : '',
          });
        }
      } catch {
        if (!cancelado) {
          setDisponibilidad((prev) => ({ ...prev, verificando: false }));
        }
      }
    }, 400);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [
    visible,
    idAcademia,
    admin?.id,
    valores.nombreUsuario,
    valores.tipoCedula,
    valores.cedula,
    valores.correo,
    valores.telefonoPrefijo,
    valores.telefonoAbonado,
    validacion.errores.nombreUsuario,
    validacion.errores.cedula,
    validacion.errores.correo,
    validacion.errores.telefonoAbonado,
  ]);

  const actualizar = (campo, valor) => {
    setErrorGeneral('');
    setTocados((prev) => ({ ...prev, [campo]: true }));
    setValores((prev) => ({ ...prev, [campo]: valor }));
  };

  const errorCampo = (campo, extra = '') => {
    if (extra) {
      return extra;
    }
    return tocados[campo] ? validacion.errores[campo] : '';
  };

  const tieneConflictos = Boolean(
    disponibilidad.nombreUsuario ||
      disponibilidad.cedula ||
      disponibilidad.correo ||
      disponibilidad.telefono
  );
  const puedeGuardar = validacion.esValido && !tieneConflictos && !disponibilidad.verificando;

  const manejarGuardar = async () => {
    if (!puedeGuardar) {
      return;
    }
    setErrorGeneral('');

    const payload = {
      nombre: valores.nombre.trim(),
      apellido: valores.apellido.trim(),
      tipo_cedula: valores.tipoCedula,
      cedula: valores.cedula.trim(),
      nombre_usuario: valores.nombreUsuario.trim().toLowerCase(),
      correo: valores.correo.trim().toLowerCase() || null,
      telefono: componerTelefonoVe(valores.telefonoPrefijo, valores.telefonoAbonado),
    };

    if (!modoEdicion) {
      payload.clave = valores.clave;
    }

    try {
      await onGuardar(payload);
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo guardar el administrador.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar administrador' : 'Nuevo administrador'}
      subtitulo={nombreAcademia || 'Aprovisionamiento de acceso administrativo'}
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear administrador'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nombre"
        valor={valores.nombre}
        onChangeText={(txt) => actualizar('nombre', sanitizarSoloTexto(txt))}
        placeholder="Ej. María"
        regla="Solo letras. Máximo 50 caracteres."
        error={errorCampo('nombre')}
        maxLength={MAX_NOMBRE}
        mostrarContador
      />

      <Input
        etiqueta="Apellido"
        valor={valores.apellido}
        onChangeText={(txt) => actualizar('apellido', sanitizarSoloTexto(txt))}
        placeholder="Ej. Pérez"
        regla="Solo letras. Máximo 50 caracteres."
        error={errorCampo('apellido')}
        maxLength={MAX_NOMBRE}
        mostrarContador
      />

      <View style={styles.filaDoble}>
        <View style={styles.columnaTipo}>
          <Select
            etiqueta="Tipo"
            valor={valores.tipoCedula}
            opciones={OPCIONES_TIPO_CEDULA}
            onSeleccionar={(v) => {
              actualizar('tipoCedula', v);
              actualizar('cedula', sanitizarCedula(valores.cedula, v));
            }}
            tituloModal="Tipo de documento"
          />
        </View>
        <View style={styles.columnaLarga}>
          <Input
            etiqueta="Cédula / Documento"
            valor={valores.cedula}
            onChangeText={(txt) =>
              actualizar('cedula', sanitizarCedula(txt, valores.tipoCedula))
            }
            placeholder="23456789"
            regla={obtenerReglaCedula(valores.tipoCedula)}
            error={errorCampo('cedula', disponibilidad.cedula)}
            keyboardType={valores.tipoCedula === 'P' ? 'default' : 'numeric'}
            autoCapitalize="characters"
            maxLength={obtenerMaxCedula(valores.tipoCedula)}
            mostrarContador
          />
        </View>
      </View>

      <Input
        etiqueta="Nombre de usuario"
        valor={valores.nombreUsuario}
        onChangeText={(txt) => actualizar('nombreUsuario', sanitizarNombreUsuario(txt))}
        placeholder="Ej. bqto_admin"
        regla="Entre 3 y 20 caracteres en minúsculas sin espacios."
        error={errorCampo('nombreUsuario', disponibilidad.nombreUsuario)}
        autoCapitalize="none"
        maxLength={MAX_USUARIO}
        mostrarContador
      />

      {!modoEdicion ? (
        <Input
          etiqueta="Contraseña inicial"
          valor={valores.clave}
          onChangeText={(txt) => actualizar('clave', txt.replace(/\s/g, ''))}
          placeholder="Ej. Admin2026*"
          regla="8–32 caracteres: mayúscula, minúscula, número y símbolo."
          error={errorCampo('clave')}
          seguro
          autoCapitalize="none"
          maxLength={MAX_CLAVE}
          mostrarContador
        />
      ) : null}

      <Input
        etiqueta="Correo electrónico (opcional)"
        valor={valores.correo}
        onChangeText={(txt) => actualizar('correo', txt.trim().toLowerCase())}
        placeholder="admin@academia.com"
        regla="Opcional. Formato de correo válido."
        error={errorCampo('correo', disponibilidad.correo)}
        keyboardType="email-address"
        autoCapitalize="none"
        maxLength={MAX_CORREO}
        mostrarContador
      />

      <View style={styles.filaDoble}>
        <View style={styles.columnaCorta}>
          <Select
            etiqueta="Prefijo"
            valor={valores.telefonoPrefijo}
            opciones={OPCIONES_PREFIJO_VE}
            onSeleccionar={(v) => actualizar('telefonoPrefijo', v)}
            tituloModal="Prefijo móvil"
          />
        </View>
        <View style={styles.columnaLarga}>
          <Input
            etiqueta="Teléfono móvil (opcional)"
            valor={valores.telefonoAbonado}
            onChangeText={(txt) => actualizar('telefonoAbonado', sanitizarAbonadoVe(txt))}
            placeholder="7654321"
            regla="7 dígitos de abonado."
            error={errorCampo('telefonoAbonado', disponibilidad.telefono)}
            keyboardType="numeric"
            maxLength={DIGITOS_ABONADO_VE}
            mostrarContador
          />
        </View>
      </View>
    </FormModal>
  );
}

const styles = StyleSheet.create({
  filaDoble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  columnaTipo: {
    width: 96,
  },
  columnaCorta: {
    width: 112,
  },
  columnaLarga: {
    flex: 1,
  },
});
