export const LIGHT_COLORS = {
  bgCanvas: '#F8F9FA',
  bgSurface: '#FFFFFF',
  bgElevated: '#FFFFFF',
  bgSubtle: '#F1F5F9',

  brandPrimary: '#14357A',
  brandPrimaryDark: '#102A63',
  brandPrimarySoft: '#E8F2FC',
  brandInteractive: '#008BA5',
  brandAccent: '#26D3B4',
  brandAccentSoft: '#E6FAF6',
  heroBg: '#102A63',

  textPrimary: '#0A1136',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textOnPrimary: '#FFFFFF',
  textOnAccent: '#0A1136',
  textOnHero: '#FFFFFF',
  headerSubtext: 'rgba(248, 249, 250, 0.82)',

  borderSubtle: '#E2E8F0',
  borderStrong: '#CBD5E1',
  borderFocus: '#008BA5',
  borderError: '#B91C1C',

  success: '#15803D',
  successBg: '#DCFCE7',
  successBorder: '#86EFAC',

  warning: '#92400E',
  warningBg: '#FEF3C7',
  warningBorder: '#FDE68A',

  danger: '#B91C1C',
  dangerBg: '#FEE2E2',
  dangerBorder: '#FCA5A5',

  info: '#0369A1',
  infoBg: '#E0F2FE',
  infoBorder: '#7DD3FC',

  overlay: 'rgba(10, 17, 54, 0.62)',
  overlayLight: 'rgba(255, 255, 255, 0.14)',
  overlayDark: 'rgba(10, 17, 54, 0.16)',
};

export const DARK_COLORS = {
  bgCanvas: '#0A1136',
  bgSurface: '#111A4A',
  bgElevated: '#18235E',
  bgSubtle: '#152054',

  brandPrimary: '#26D3B4',
  brandPrimaryDark: '#1FC2A4',
  brandPrimarySoft: 'rgba(38, 211, 180, 0.14)',
  brandInteractive: '#2CC4DF',
  brandAccent: '#26D3B4',
  brandAccentSoft: 'rgba(38, 211, 180, 0.16)',
  heroBg: '#070C29',

  textPrimary: '#F8F9FA',
  textSecondary: '#B8C2E0',
  textMuted: '#7E8BB8',
  textOnPrimary: '#0A1136',
  textOnAccent: '#0A1136',
  textOnHero: '#F8F9FA',
  headerSubtext: 'rgba(248, 249, 250, 0.82)',

  borderSubtle: '#233075',
  borderStrong: '#334494',
  borderFocus: '#26D3B4',
  borderError: '#F87171',

  success: '#4ADE80',
  successBg: 'rgba(74, 222, 128, 0.14)',
  successBorder: 'rgba(74, 222, 128, 0.35)',

  warning: '#FBBF24',
  warningBg: 'rgba(251, 191, 36, 0.14)',
  warningBorder: 'rgba(251, 191, 36, 0.35)',

  danger: '#F87171',
  dangerBg: 'rgba(248, 113, 113, 0.14)',
  dangerBorder: 'rgba(248, 113, 113, 0.35)',

  info: '#38BDF8',
  infoBg: 'rgba(56, 189, 248, 0.14)',
  infoBorder: 'rgba(56, 189, 248, 0.35)',

  overlay: 'rgba(4, 7, 24, 0.78)',
  overlayLight: 'rgba(255, 255, 255, 0.12)',
  overlayDark: 'rgba(0, 0, 0, 0.28)',
};

export const COLORS = LIGHT_COLORS;

export const FONT_FAMILIES = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  monoRegular: 'JetBrainsMono_400Regular',
  monoMedium: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
};

export const TABULAR_NUMS = {
  fontVariant: ['tabular-nums'],
};

export const TYPOGRAPHY = {
  display: {
    fontFamily: FONT_FAMILIES.bold,
    fontSize: 32,
    lineHeight: 37,
  },
  h1: {
    fontFamily: FONT_FAMILIES.bold,
    fontSize: 24,
    lineHeight: 30,
  },
  h2: {
    fontFamily: FONT_FAMILIES.bold,
    fontSize: 20,
    lineHeight: 26,
  },
  sectionTitle: {
    fontFamily: FONT_FAMILIES.bold,
    fontSize: 16,
    lineHeight: 22,
  },
  cardTitle: {
    fontFamily: FONT_FAMILIES.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  body: {
    fontFamily: FONT_FAMILIES.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: FONT_FAMILIES.medium,
    fontSize: 14,
    lineHeight: 21,
  },
  label: {
    fontFamily: FONT_FAMILIES.semiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  caption: {
    fontFamily: FONT_FAMILIES.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  badge: {
    fontFamily: FONT_FAMILIES.bold,
    fontSize: 11,
    lineHeight: 14,
  },
  mono: {
    fontFamily: FONT_FAMILIES.monoMedium,
    fontSize: 13,
    lineHeight: 18,
    ...TABULAR_NUMS,
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
};

export const RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  sheet: 28,
  full: 9999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#0A1136',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  card: {
    shadowColor: '#0A1136',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  floating: {
    shadowColor: '#0A1136',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 6,
  },
};
