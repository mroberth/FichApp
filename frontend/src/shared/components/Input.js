import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function Input({
  etiqueta,
  valor = '',
  onChangeText,
  placeholder,
  regla,
  error,
  maxLength,
  mostrarContador = true,
  seguro = false,
  iconoIzquierdo = null,
  deshabilitado = false,
  autoCapitalize = 'sentences',
  autoCorrect = false,
  keyboardType = 'default',
  returnKeyType = 'done',
  onSubmitEditing,
  inputRef,
  textContentType,
  autoComplete,
  importantForAutofill = 'auto',
  style,
}) {
  const { colors } = useTheme();
  const [enfocado, setEnfocado] = useState(false);
  const [ocultarTexto, setOcultarTexto] = useState(seguro);

  const longitudActual = typeof valor === 'string' ? valor.length : 0;
  const tieneError = Boolean(error);

  const colorBorde = tieneError
    ? colors.borderError
    : enfocado
      ? colors.borderFocus
      : colors.borderStrong;

  const grosorBorde = enfocado || tieneError ? 1.5 : 1;

  return (
    <View style={[styles.contenedor, style]}>
      {(etiqueta || (mostrarContador && maxLength)) && (
        <View style={styles.filaEtiqueta}>
          {etiqueta ? (
            <Text style={[TYPOGRAPHY.label, { color: colors.textSecondary }]}>{etiqueta}</Text>
          ) : (
            <View />
          )}

          {mostrarContador && typeof maxLength === 'number' ? (
            <Text
              style={[
                TYPOGRAPHY.caption,
                TABULAR_NUMS,
                {
                  color: tieneError
                    ? colors.danger
                    : longitudActual >= maxLength
                      ? colors.warning
                      : colors.textMuted,
                },
              ]}
            >
              {longitudActual}/{maxLength}
            </Text>
          ) : null}
        </View>
      )}

      <View
        style={[
          styles.cajaInput,
          {
            backgroundColor: deshabilitado ? colors.bgSubtle : colors.bgSurface,
            borderColor: colorBorde,
            borderWidth: grosorBorde,
          },
        ]}
      >
        {iconoIzquierdo ? <View style={styles.iconoIzquierdo}>{iconoIzquierdo}</View> : null}

        <TextInput
          ref={inputRef}
          value={valor}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          maxLength={maxLength}
          editable={!deshabilitado}
          secureTextEntry={seguro && ocultarTexto}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          keyboardType={keyboardType}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          textContentType={textContentType}
          autoComplete={autoComplete}
          importantForAutofill={importantForAutofill}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
          style={[
            TYPOGRAPHY.body,
            styles.campo,
            {
              color: deshabilitado ? colors.textMuted : colors.textPrimary,
            },
          ]}
        />

        {seguro ? (
          <Pressable
            onPress={() => setOcultarTexto((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={ocultarTexto ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            hitSlop={8}
            style={styles.botonOjo}
          >
            {ocultarTexto ? (
              <Eye size={20} strokeWidth={1.75} color={colors.textMuted} />
            ) : (
              <EyeOff size={20} strokeWidth={1.75} color={colors.brandInteractive} />
            )}
          </Pressable>
        ) : null}
      </View>

      {tieneError ? (
        <Text style={[TYPOGRAPHY.caption, styles.mensajeAyuda, { color: colors.danger }]}>
          {error}
        </Text>
      ) : regla ? (
        <Text style={[TYPOGRAPHY.caption, styles.mensajeAyuda, { color: colors.textMuted }]}>
          {regla}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    width: '100%',
  },
  filaEtiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs + 2,
  },
  cajaInput: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
  },
  iconoIzquierdo: {
    marginRight: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  campo: {
    flex: 1,
    minHeight: 46,
    paddingVertical: SPACING.sm,
  },
  botonOjo: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -SPACING.sm,
  },
  mensajeAyuda: {
    marginTop: SPACING.xs,
  },
});
