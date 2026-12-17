import React, { useEffect, useMemo, useState } from 'react';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import { validarCambioClave } from '../validators/perfilValidator';

export function CambiarClaveModal({ visible, guardando, onGuardar, onCerrar }) {
  const [claveActual, setClaveActual] = useState('');
  const [claveNueva, setClaveNueva] = useState('');
  const [confirmarClave, setConfirmarClave] = useState('');
  const [cerrarOtrasSesiones, setCerrarOtrasSesiones] = useState(true);
  const [tocados, setTocados] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (visible) {
      setClaveActual('');
      setClaveNueva('');
      setConfirmarClave('');
      setCerrarOtrasSesiones(true);
      setTocados({});
      setErrorGeneral('');
    }
  }, [visible]);

  const marcarTocado = (campo) => {
    setTocados((prev) => (prev[campo] ? prev : { ...prev, [campo]: true }));
  };

  const validacion = useMemo(
    () => validarCambioClave({ claveActual, claveNueva, confirmarClave }),
    [claveActual, claveNueva, confirmarClave]
  );

  const manejarGuardar = async () => {
    setTocados({ claveActual: true, claveNueva: true, confirmarClave: true });
    if (!validacion.valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onGuardar({
        clave_actual: claveActual,
        clave_nueva: claveNueva,
        cerrar_otras_sesiones: cerrarOtrasSesiones,
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo actualizar la contraseña.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Cambiar contraseña"
      subtitulo="Protege tu cuenta con una contraseña segura."
      textoGuardar="Actualizar contraseña"
      guardando={guardando}
      puedeGuardar={validacion.valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Contraseña actual"
        valor={claveActual}
        onChangeText={(texto) => {
          setClaveActual(texto);
          marcarTocado('claveActual');
        }}
        placeholder="Ingresa tu contraseña vigente"
        regla="Requerida para confirmar tu identidad."
        error={tocados.claveActual ? validacion.errores.claveActual : ''}
        seguro
        autoCapitalize="none"
        maxLength={32}
        mostrarContador
      />

      <Input
        etiqueta="Nueva contraseña"
        valor={claveNueva}
        onChangeText={(texto) => {
          setClaveNueva(texto);
          marcarTocado('claveNueva');
        }}
        placeholder="Mínimo 8 caracteres"
        regla="8–32 caracteres sin espacios, con mayúscula, minúscula, número y símbolo."
        error={tocados.claveNueva ? validacion.errores.claveNueva : ''}
        seguro
        autoCapitalize="none"
        maxLength={32}
        mostrarContador
      />

      <Input
        etiqueta="Confirmar nueva contraseña"
        valor={confirmarClave}
        onChangeText={(texto) => {
          setConfirmarClave(texto);
          marcarTocado('confirmarClave');
        }}
        placeholder="Repite la nueva contraseña"
        regla="Debe coincidir exactamente con la nueva contraseña."
        error={tocados.confirmarClave ? validacion.errores.confirmarClave : ''}
        seguro
        autoCapitalize="none"
        maxLength={32}
        mostrarContador
      />

      <ToggleCheck
        etiqueta="Cerrar sesión en otros dispositivos"
        descripcion="Revoca los accesos abiertos en otros teléfonos manteniendo esta sesión activa."
        valor={cerrarOtrasSesiones}
        onCambiar={setCerrarOtrasSesiones}
      />
    </FormModal>
  );
}
