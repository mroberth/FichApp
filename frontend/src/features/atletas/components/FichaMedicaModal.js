import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Activity, AlertTriangle, Phone, User } from 'lucide-react-native';
import { DatePicker } from '../../../shared/components/DatePicker';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { useFichaMedica } from '../hooks/useAtletas';
import {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CONTACTO_EMERGENCIA,
  MAX_TEXTO_MEDICO,
  obtenerHoyIsoLocal,
  OPCIONES_GRUPO_SANGUINEO,
  OPCIONES_PREFIJO_VE,
  sanitizarAbonadoVe,
  sanitizarContactoEmergencia,
  sanitizarTextoMedico,
  validarFormularioFichaMedica,
} from '../validators/atletaValidator';

const ESTADO_INICIAL = {
  grupoSanguineo: '',
  alergias: '',
  condicionMedica: '',
  contactoEmergencia: '',
  telefonoPrefijo: '0412',
  telefonoAbonado: '',
  fechaCertificadoMedico: '',
};

export function FichaMedicaModal({
  visible,
  atleta = null,
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const hoyIso = useMemo(() => obtenerHoyIsoLocal(), []);
  const { ficha, cargando, error, recargar } = useFichaMedica(atleta?.id, visible);

  const [valores, setValores] = useState(ESTADO_INICIAL);
  const [tocado, setTocado] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocado({});

    if (ficha) {
      const { prefijo, abonado } = descomponerTelefonoVe(ficha.numero_emergencia);
      setValores({
        grupoSanguineo: ficha.grupo_sanguineo || '',
        alergias: ficha.alergias || '',
        condicionMedica: ficha.condicion_medica || '',
        contactoEmergencia: ficha.contacto_emergencia || '',
        telefonoPrefijo: prefijo,
        telefonoAbonado: abonado,
        fechaCertificadoMedico: ficha.fecha_certificado_medico
          ? String(ficha.fecha_certificado_medico).slice(0, 10)
          : '',
      });
    } else if (!cargando) {
      setValores(ESTADO_INICIAL);
    }
  }, [visible, atleta?.id, ficha, cargando]);

  const validacion = useMemo(() => validarFormularioFichaMedica(valores), [valores]);

  const hayAlgunDato = Boolean(
    valores.grupoSanguineo ||
      valores.alergias.trim() ||
      valores.condicionMedica.trim() ||
      valores.contactoEmergencia.trim() ||
      valores.telefonoAbonado.trim() ||
      valores.fechaCertificadoMedico.trim()
  );

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const puedeGuardar = !cargando && !error && validacion.esValido && hayAlgunDato && !guardando;

  const manejarGuardar = async () => {
    setTocado({
      grupoSanguineo: true,
      alergias: true,
      condicionMedica: true,
      contactoEmergencia: true,
      telefonoAbonado: true,
      fechaCertificadoMedico: true,
    });

    if (!hayAlgunDato) {
      setErrorGeneral('Completa al menos un dato clínico o de emergencia para guardar la ficha.');
      return;
    }

    if (!puedeGuardar || !atleta?.id) {
      return;
    }

    const payload = {
      grupo_sanguineo: valores.grupoSanguineo || null,
      alergias: valores.alergias.trim() || null,
      condicion_medica: valores.condicionMedica.trim() || null,
      contacto_emergencia: valores.contactoEmergencia.trim() || null,
      numero_emergencia: componerTelefonoVe(valores.telefonoPrefijo, valores.telefonoAbonado),
      fecha_certificado_medico: valores.fechaCertificadoMedico.trim() || null,
    };

    try {
      setErrorGeneral('');
      await onGuardar(atleta.id, payload);
    } catch (err) {
      setErrorGeneral(
        err?.mensaje || err?.message || 'No se pudo guardar la ficha médica. Intenta de nuevo.'
      );
    }
  };

  const nombreAtleta = atleta ? `${atleta.nombre} ${atleta.apellido}` : 'Atleta';

  return (
    <FormModal
      visible={visible}
      titulo="Ficha médica"
      subtitulo={`${nombreAtleta} (${ficha ? 'Actualizar registro clínico' : 'Carga de emergencias'})`}
      errorGeneral={errorGeneral}
      textoGuardar="Guardar ficha"
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      {cargando ? (
        <StateView estado="loading" compacto titulo="Consultando ficha médica..." />
      ) : error ? (
        <StateView
          estado="error"
          compacto
          titulo="No se pudo cargar la ficha médica"
          mensaje={error?.mensaje || error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : (
        <>
          <Select
            etiqueta="Grupo sanguíneo"
            valor={valores.grupoSanguineo}
            opciones={OPCIONES_GRUPO_SANGUINEO}
            onSeleccionar={(grupo) => actualizarCampo('grupoSanguineo', grupo)}
            error={tocado.grupoSanguineo ? validacion.errores.grupoSanguineo : ''}
            regla="Dato crítico para atención médica inmediata en cancha."
            tituloModal="Grupo sanguíneo"
            deshabilitado={guardando}
          />

          <Input
            etiqueta="Alergias (opcional)"
            valor={valores.alergias}
            onChangeText={(texto) => actualizarCampo('alergias', sanitizarTextoMedico(texto))}
            placeholder="Ej. Penicilina, picaduras o ninguna conocida"
            regla="Medicamentos, alimentos o agentes ambientales. Máximo 250."
            error={tocado.alergias ? validacion.errores.alergias : ''}
            maxLength={MAX_TEXTO_MEDICO}
            mostrarContador
            deshabilitado={guardando}
            iconoIzquierdo={<AlertTriangle size={18} strokeWidth={1.75} color={colors.textMuted} />}
          />

          <Input
            etiqueta="Condición médica (opcional)"
            valor={valores.condicionMedica}
            onChangeText={(texto) =>
              actualizarCampo('condicionMedica', sanitizarTextoMedico(texto))
            }
            placeholder="Ej. Asma leve, usa inhalador antes de jugar"
            regla="Lesiones previas, tratamientos o indicaciones físicas. Máximo 250."
            error={tocado.condicionMedica ? validacion.errores.condicionMedica : ''}
            maxLength={MAX_TEXTO_MEDICO}
            mostrarContador
            deshabilitado={guardando}
            iconoIzquierdo={<Activity size={18} strokeWidth={1.75} color={colors.textMuted} />}
          />

          <Input
            etiqueta="Contacto de emergencia (opcional)"
            valor={valores.contactoEmergencia}
            onChangeText={(texto) =>
              actualizarCampo('contactoEmergencia', sanitizarContactoEmergencia(texto))
            }
            placeholder="Ej. María Morales (Madre)"
            regla="Nombre de la persona a contactar ante un incidente. Máximo 100."
            error={tocado.contactoEmergencia ? validacion.errores.contactoEmergencia : ''}
            maxLength={MAX_CONTACTO_EMERGENCIA}
            mostrarContador
            autoCapitalize="words"
            deshabilitado={guardando}
            iconoIzquierdo={<User size={18} strokeWidth={1.75} color={colors.textMuted} />}
          />

          <View style={styles.filaDoble}>
            <View style={styles.columnaPrefijoTel}>
              <Select
                etiqueta="Prefijo"
                valor={valores.telefonoPrefijo}
                opciones={OPCIONES_PREFIJO_VE}
                onSeleccionar={(prefijo) => actualizarCampo('telefonoPrefijo', prefijo)}
                tituloModal="Operadora móvil (VE)"
                deshabilitado={guardando}
              />
            </View>
            <View style={styles.columnaFlexible}>
              <Input
                etiqueta="Teléfono de emergencia (opcional)"
                valor={valores.telefonoAbonado}
                onChangeText={(texto) =>
                  actualizarCampo('telefonoAbonado', sanitizarAbonadoVe(texto))
                }
                placeholder="1234567"
                regla="7 dígitos de abonado (11 en total)."
                error={tocado.telefonoAbonado ? validacion.errores.telefonoAbonado : ''}
                maxLength={DIGITOS_ABONADO_VE}
                mostrarContador
                keyboardType="numeric"
                deshabilitado={guardando}
                iconoIzquierdo={<Phone size={18} strokeWidth={1.75} color={colors.textMuted} />}
              />
            </View>
          </View>

          <DatePicker
            etiqueta="Fecha de certificado médico (opcional)"
            valor={valores.fechaCertificadoMedico}
            onSeleccionar={(fecha) => actualizarCampo('fechaCertificadoMedico', fecha)}
            placeholder="Sin certificado registrado"
            opcional
            fechaMinima="2015-01-01"
            fechaMaxima={hoyIso}
            fechaSugerida={hoyIso}
            regla="Fecha de emisión del último certificado de aptitud deportiva."
            error={
              tocado.fechaCertificadoMedico ? validacion.errores.fechaCertificadoMedico : ''
            }
            tituloModal="Fecha de certificado médico"
            deshabilitado={guardando}
          />
        </>
      )}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  filaDoble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  columnaPrefijoTel: {
    width: 108,
  },
  columnaFlexible: {
    flex: 1,
  },
});
