import React, { useEffect, useMemo, useState } from 'react';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import { MAX_CLAVE } from '../../usuarios/validators/usuarioValidator';
import {
  MAX_MOTIVO,
  validarFormularioRestablecerClave,
} from '../validators/backofficeValidator';

export function RestablecerClaveModal({
  visible,
  admin,
  guardando = false,
  onConfirmar,
  onCerrar,
}) {
  const [claveNueva, setClaveNueva] = useState('');
  const [confirmarClave, setConfirmarClave] = useState('');
  const [cerrarSesiones, setCerrarSesiones] = useState(true);
  const [motivo, setMotivo] = useState('');
  const [tocados, setTocados] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }
    setClaveNueva('');
    setConfirmarClave('');
    setCerrarSesiones(true);
    setMotivo('');
    setTocados({});
    setErrorGeneral('');
  }, [visible, admin?.id]);

  const validacion = useMemo(
    () => validarFormularioRestablecerClave({ claveNueva, confirmarClave, motivo }),
    [claveNueva, confirmarClave, motivo]
  );

  if (!admin) {
    return null;
  }

  const nombreCompleto = [admin.nombre, admin.apellido].filter(Boolean).join(' ');

  const manejarGuardar = async () => {
    if (!validacion.esValido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onConfirmar({
        clave_nueva: claveNueva,
        cerrar_sesiones: cerrarSesiones,
        motivo: motivo.trim() || null,
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo restablecer la contraseña.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Restablecer contraseña"
      subtitulo={`${nombreCompleto} (@${admin.nombre_usuario})`}
      textoGuardar="Restablecer clave"
      guardando={guardando}
      puedeGuardar={validacion.esValido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nueva contraseña temporal"
        valor={claveNueva}
        onChangeText={(txt) => {
          setTocados((prev) => ({ ...prev, claveNueva: true }));
          setClaveNueva(txt.replace(/\s/g, ''));
        }}
        placeholder="Ej. Clave2026*"
        regla="8–32 caracteres sin espacios: mayúscula, minúscula, número y símbolo."
        error={tocados.claveNueva ? validacion.errores.claveNueva : ''}
        seguro
        autoCapitalize="none"
        maxLength={MAX_CLAVE}
        mostrarContador
      />

      <Input
        etiqueta="Confirmar contraseña"
        valor={confirmarClave}
        onChangeText={(txt) => {
          setTocados((prev) => ({ ...prev, confirmarClave: true }));
          setConfirmarClave(txt.replace(/\s/g, ''));
        }}
        placeholder="Repite la contraseña"
        regla="Debe coincidir exactamente con la nueva contraseña."
        error={tocados.confirmarClave ? validacion.errores.confirmarClave : ''}
        seguro
        autoCapitalize="none"
        maxLength={MAX_CLAVE}
        mostrarContador
      />

      <ToggleCheck
        etiqueta="Cerrar todas las sesiones activas"
        descripcion="Obliga al administrador a iniciar sesión nuevamente con la clave restablecida."
        valor={cerrarSesiones}
        onCambiar={setCerrarSesiones}
      />

      <Input
        etiqueta="Motivo de soporte (opcional)"
        valor={motivo}
        onChangeText={(txt) => {
          setTocados((prev) => ({ ...prev, motivo: true }));
          setMotivo(txt);
        }}
        placeholder="Ej. Solicitud por pérdida de acceso"
        regla="Queda asentado en la bitácora de auditoría."
        error={tocados.motivo ? validacion.errores.motivo : ''}
        maxLength={MAX_MOTIVO}
        mostrarContador
      />
    </FormModal>
  );
}
