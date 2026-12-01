import { Platform } from 'react-native';

export const fonts = {
  serif: 'BricolageGrotesque_600SemiBold',
  serifBold: 'BricolageGrotesque_700Bold',
  sans: 'Manrope_400Regular',
  sansMedium: 'Manrope_500Medium',
  sansSemi: 'Manrope_600SemiBold',
  sansBold: 'Manrope_700Bold',
};

const light = {
  mode: 'light' as const,
  bg: '#F6F8F8',
  bgAlt: '#EDF2F2',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F5',
  ink: '#101C24',
  inkSoft: '#33474F',
  muted: '#6B7F86',
  line: '#E0E8E8',
  copper: '#0E7C6B',
  copperDark: '#0A5A4E',
  copperSoft: '#DCF0EB',
  forest: '#1B4B5A',
  forestSoft: '#DBE9ED',
  sand: '#EDF2F2',
  danger: '#C0392B',
  dangerSoft: '#FBE4E1',
  warning: '#B7791F',
  warningSoft: '#FBEFD8',
  success: '#1E7A4E',
  successSoft: '#DDEFE5',
  overlay: 'rgba(16, 28, 36, 0.55)',
  shadow: '#0B1A22',
  tabBar: '#FFFFFF',
};

const dark = {
  mode: 'dark' as const,
  bg: '#0C1519',
  bgAlt: '#111E23',
  surface: '#152329',
  surfaceMuted: '#1C2E35',
  ink: '#EBF2F2',
  inkSoft: '#BBD0D1',
  muted: '#84A0A3',
  line: '#26383F',
  copper: '#3FC2AC',
  copperDark: '#6AD6C2',
  copperSoft: '#0F3A34',
  forest: '#7BC3D4',
  forestSoft: '#12313A',
  sand: '#1C2E35',
  danger: '#F08A7A',
  dangerSoft: '#3A1F1B',
  warning: '#E7BB6A',
  warningSoft: '#3A2C18',
  success: '#6FCF9B',
  successSoft: '#0F2E22',
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: '#000000',
  tabBar: '#111E23',
};

export type Palette = Omit<typeof light, 'mode'> & { mode: 'light' | 'dark' };

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const shadow = (c: Palette, strength = 1) =>
  Platform.OS === 'android'
    ? { elevation: 2 * strength }
    : {
        shadowColor: c.shadow,
        shadowOpacity: 0.08 * strength,
        shadowRadius: 14 * strength,
        shadowOffset: { width: 0, height: 6 * strength },
      };

export const getPalette = (mode: 'light' | 'dark'): Palette => (mode === 'dark' ? (dark as unknown as Palette) : light);

export const statusTone = (c: Palette, status: string) => {
  switch (status) {
    case 'delivered':
    case 'resolved':
    case 'approved':
      return { fg: c.success, bg: c.successSoft };
    case 'cancelled':
    case 'rejected':
      return { fg: c.danger, bg: c.dangerSoft };
    case 'shipped':
    case 'scheduled':
    case 'in_progress':
      return { fg: c.copper, bg: c.copperSoft };
    case 'placed':
    case 'open':
    case 'pending':
      return { fg: c.warning, bg: c.warningSoft };
    default:
      return { fg: c.forest, bg: c.forestSoft };
  }
};
