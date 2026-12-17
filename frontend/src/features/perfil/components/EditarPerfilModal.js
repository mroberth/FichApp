import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { SPACING } from '../../../shared/theme/tokens';
import {
  PREFIJOS_TELEFONO_VE,
  sanitizarAbonadoTelefono,
  sanitizarSoloLetras,
  separarTelefonoVE,
  validarPerfil,
} from '../validators/perfilValidator';

export function EditarPerfilModal({
  visible,
  usuario,
  guardando,
  onGuardar,
  onCerrar,
}) {
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [correo, setCorreo] = useState('');
  const [prefijo, setPrefijo] = useState('0414');
  const [abonado, setAbonado] = useState('');
  const [tocados, setTocados] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }
    const tel = separarTelefonoVE(usuario?.telefono);
    setNombre(usuario?.nombre || '');
    setApellido(usuario?.apellido || '');
    setCorreo(usuario?.correo || '');
    setPrefijo(tel.prefijo);
    setAbonado(tel.abonado);
    setTocados({});
    setErrorGeneral('');
  }, [visible, usuario]);

  const marcarTocado = (campo) => {
    setTocados((prev) => (prev[campo] ? prev : { ...prev, [campo]: true }));
  };

  const validacion = useMemo(
    () => validarPerfil({ nombre, apellido, correo, abonado }),
    [nombre, apellido, correo, abonado]
  );

  const manejarGuardar = async () => {
    setTocados({ nombre: true, apellido: true, correo: true, abonado: true });
    if (!validacion.valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onGuardar({
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        correo: correo.trim() || null,
        telefono: abonado ? `${prefijo}${abonado}` : null,
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudieron guardar los cambios del perfil.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Editar datos personales"
      subtitulo="Actualiza tu nombre, correo electrónico y teléfono de contacto."
      textoGuardar="Guardar cambios"
      guardando={guardando}
      puedeGuardar={validacion.valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nombre"
        valor={nombre}
        onChangeText={(texto) => {
          setNombre(sanitizarSoloLetras(texto));
          marcarTocado('nombre');
        }}
        placeholder="Ej. Roberth"
        regla="Solo letras. Máximo 50 caracteres."
        error={tocados.nombre ? validacion.errores.nombre : ''}
        maxLength={50}
        mostrarContador
      />

      <Input
        etiqueta="Apellido"
        valor={apellido}
        onChangeText={(texto) => {
          setApellido(sanitizarSoloLetras(texto));
          marcarTocado('apellido');
        }}
        placeholder="Ej. Matos"
        regla="Solo letras. Máximo 50 caracteres."
        error={tocados.apellido ? validacion.errores.apellido : ''}
        maxLength={50}
        mostrarContador
      />

      <Input
        etiqueta="Correo electrónico (opcional)"
        valor={correo}
        onChangeText={(texto) => {
          setCorreo(texto.trim().toLowerCase());
          marcarTocado('correo');
        }}
        placeholder="ejemplo@academia.com"
        regla="Correo válido para contacto administrativo."
        error={tocados.correo ? validacion.errores.correo : ''}
        keyboardType="email-address"
        autoCapitalize="none"
        maxLength={150}
        mostrarContador
      />

      <View style={styles.filaTelefono}>
        <View style={styles.prefijoCol}>
          <Select
            etiqueta="Prefijo"
            valor={prefijo}
            opciones={PREFIJOS_TELEFONO_VE}
            onSeleccionar={setPrefijo}
            tituloModal="Operadora móvil"
          />
        </View>
        <View style={styles.abonadoCol}>
          <Input
            etiqueta="Teléfono móvil (opcional)"
            valor={abonado}
            onChangeText={(texto) => {
              setAbonado(sanitizarAbonadoTelefono(texto));
              marcarTocado('abonado');
            }}
            placeholder="1234567"
            regla="7 dígitos numéricos."
            error={tocados.abonado ? validacion.errores.abonado : ''}
            keyboardType="phone-pad"
            maxLength={7}
            mostrarContador
          />
        </View>
      </View>
    </FormModal>
  );
}

const styles = StyleSheet.create({
  filaTelefono: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'flex-start',
  },
  prefijoCol: {
    width: 112,
  },
  abonadoCol: {
    flex: 1,
  },
});
