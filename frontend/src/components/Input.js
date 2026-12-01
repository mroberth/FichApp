// src/components/Input.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS } from '../theme/tokens';

export const Input = ({
  label,
  value,
  valor,
  onChangeText,
  onChangeTexto,
  placeholder,
  error,
  aviso,
  regla = null,
  secureTextEntry = false,
  autoCapitalize = 'none',
  keyboardType = 'default',
  maxLength,
  editable = true,
  mostrarContador = true, // Regla fija FichApp: Contador siempre activo en todos los inputs
  style,
}) => {
  const valorEfectivo = value !== undefined ? value : (valor !== undefined ? valor : '');
  const onChangeEfectivo = onChangeText || onChangeTexto;

  const [enfocado, setEnfocado] = useState(false);
  const [oculto, setOculto] = useState(secureTextEntry);

  const tieneError = Boolean(error);
  const tieneAviso = Boolean(aviso) && !tieneError;
  const esAvisoExito = typeof aviso === 'string' && aviso.trim().startsWith('✓');
  const tieneRegla = Boolean(regla) && !tieneError && !tieneAviso;
  const longitudActual = typeof valorEfectivo === 'string'
    ? valorEfectivo.length
    : (valorEfectivo !== null && valorEfectivo !== undefined ? String(valorEfectivo).length : 0);

  // Límite efectivo: si no se especifica explícitamente, por defecto 50 (o 10 para numérico)
  const limiteEfectivo = maxLength !== undefined ? maxLength : (keyboardType === 'numeric' ? 10 : 50);

  return (
    <View style={[styles.contenedor, style]}>
      {(Boolean(label) || mostrarContador) && (
        <View style={styles.filaCabecera}>
          {Boolean(label) ? (
            <Text style={[styles.label, tieneError && styles.labelError]}>
              {label}
            </Text>
          ) : (
            <View style={styles.espaciadorCabecera} />
          )}
          {mostrarContador && Boolean(limiteEfectivo) && (
            <Text style={styles.contador}>
              {longitudActual}/{limiteEfectivo}
            </Text>
          )}
        </View>
      )}

      <View
        style={[
          styles.cajaInput,
          enfocado && styles.cajaInputEnfocada,
          tieneError && styles.cajaInputError,
          !editable && styles.cajaInputDeshabilitada,
        ]}
      >
        <TextInput
          style={styles.input}
          value={valorEfectivo}
          onChangeText={onChangeEfectivo}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry={oculto}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          maxLength={limiteEfectivo}
          editable={editable}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
        />

        {secureTextEntry && (
          <TouchableOpacity
            style={styles.botonOjo}
            onPress={() => setOculto((prev) => !prev)}
            activeOpacity={0.7}
          >
            <Text style={styles.textoOjo}>
              {oculto ? 'Mostrar' : 'Ocultar'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {tieneError && (
        <Text style={styles.textoError}>{error}</Text>
      )}

      {tieneAviso && (
        <Text style={[styles.textoAviso, esAvisoExito && styles.textoAvisoExito]}>
          {aviso}
        </Text>
      )}

      {tieneRegla && (
        <Text style={[styles.textoRegla, enfocado && styles.textoReglaEnfocada]}>
          {regla}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  contenedor: {
    marginBottom: SPACING.base,
  },
  filaCabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 0.2,
  },
  labelError: {
    color: COLORS.danger,
  },
  contador: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  espaciadorCabecera: {
    flex: 1,
  },
  cajaInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.md,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
  },
  cajaInputEnfocada: {
    borderColor: COLORS.borderFocus,
    borderWidth: 1.5,
  },
  cajaInputError: {
    borderColor: COLORS.borderError,
  },
  cajaInputDeshabilitada: {
    backgroundColor: COLORS.bgSubtle,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: SPACING.sm,
  },
  botonOjo: {
    paddingLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  textoOjo: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.brandPrimary,
  },
  textoError: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },
  textoAviso: {
    fontSize: 11,
    color: COLORS.warning,
    marginTop: SPACING.xs,
    fontWeight: '600',
  },
  textoAvisoExito: {
    color: COLORS.success,
  },
  textoRegla: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },
  textoReglaEnfocada: {
    color: COLORS.textSecondary,
  },
});
