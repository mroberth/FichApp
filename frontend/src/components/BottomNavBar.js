// src/components/BottomNavBar.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../theme/tokens';

function IconoInicio({ color }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 10.5L12 3L21 10.5V20C21 20.5523 20.5523 21 20 21H4C3.44772 21 3 20.5523 3 20V10.5Z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9 21V12H15V21"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function IconoPersonal({ color }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16 21V19C16 17.9391 15.5786 16.9217 14.8284 16.1716C14.0783 15.4214 13.0609 15 12 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="8.5" cy="7" r="4" stroke={color} strokeWidth={2} />
      <Path
        d="M20 8V14M17 11H23"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function IconoAtletas({ color }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M17 21V19C17 17.9391 16.5786 16.9217 15.8284 16.1716C15.0783 15.4214 14.0609 15 13 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="9" cy="7" r="4" stroke={color} strokeWidth={2} />
      <Path
        d="M23 21V19C22.9986 18.177 22.7303 17.3776 22.2356 16.7212C21.7409 16.0649 21.0456 15.5849 20.25 15.35"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M16 3.13C16.8604 3.35031 17.623 3.85071 18.1676 4.55232C18.7122 5.25392 19.0078 6.11683 19.0078 7.005C19.0078 7.89317 18.7122 8.75608 18.1676 9.45768C17.623 10.1593 16.8604 10.6597 16 10.88"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function IconoClub({ color }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 9H4.5C3.67157 9 3 8.32843 3 7.5V6C3 5.17157 3.67157 4.5 4.5 4.5H6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M18 9H19.5C20.3284 9 21 8.32843 21 7.5V6C21 5.17157 20.3284 4.5 19.5 4.5H18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M6 3H18V10C18 13.3137 15.3137 16 12 16C8.68629 16 6 13.3137 6 10V3Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M12 16V20M8 21H16"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function IconoCancha({ color }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Path
        d="M12 7.5L15 10L14 14H10L9 10L12 7.5Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function IconoPerfil({ color }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 21V19C19 17.9391 18.5786 16.9217 17.8284 16.1716C17.0783 15.4214 16.0609 15 15 15H9C7.93913 15 6.92172 15.4214 6.17157 16.1716C5.42143 16.9217 5 17.9391 5 19V21"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export const BottomNavBar = ({
  tabActiva,
  onCambiarTab,
  rol = 'administrador',
}) => {
  const insets = useSafeAreaInsets();
  const esAdmin = rol === 'administrador' || rol === 'superadmin';

  // Elevación dinámica para evitar solaparse con barra de navegación Android (3 botones o gestos)
  const margenInferior = Math.max(insets.bottom, 12) + 8;

  const tabs = esAdmin
    ? [
        { id: 'inicio', label: 'Inicio', renderIcon: IconoInicio },
        { id: 'club', label: 'Club', renderIcon: IconoClub },
        { id: 'atletas', label: 'Atletas', renderIcon: IconoAtletas },
        { id: 'personal', label: 'Personal', renderIcon: IconoPersonal },
        { id: 'perfil', label: 'Mi Perfil', renderIcon: IconoPerfil },
      ]
    : [
        { id: 'inicio', label: 'Cancha', renderIcon: IconoCancha },
        { id: 'perfil', label: 'Mi Perfil', renderIcon: IconoPerfil },
      ];

  return (
    <View style={[styles.contenedorFlotante, { bottom: margenInferior }]}>
      <View style={styles.barra}>
        {tabs.map((tab) => {
          const estaActiva = tabActiva === tab.id;
          const colorIcono = estaActiva ? COLORS.brandPrimary : COLORS.textMuted;
          const IconoComponente = tab.renderIcon;

          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.botonTab, estaActiva && styles.botonTabActivo]}
              onPress={() => onCambiarTab(tab.id)}
              delayPressIn={0}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              activeOpacity={0.7}
            >
              <View style={[styles.iconoContenedor, estaActiva && styles.iconoContenedorActivo]}>
                <IconoComponente color={colorIcono} />
              </View>

              <Text style={[styles.label, estaActiva && styles.labelActivo]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  contenedorFlotante: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 100,
  },
  barra: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgSurface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingVertical: 8,
    paddingHorizontal: SPACING.md,
    justifyContent: 'space-around',
    alignItems: 'center',
    ...SHADOWS.floating,
  },
  botonTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  botonTabActivo: {},
  iconoContenedor: {
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconoContenedorActivo: {
    backgroundColor: COLORS.brandPrimarySoft,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  labelActivo: {
    color: COLORS.brandPrimary,
    fontWeight: '800',
  },
});
