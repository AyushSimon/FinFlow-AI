export type ThemeMode = 'dark' | 'light' | 'system';

export interface ThemePalette {
  mode: 'dark' | 'light';
  background: string;
  backgroundElevated: string;
  surface: string;
  surfaceAlt: string;
  surfacePressed: string;
  border: string;
  borderSubtle: string;
  primary: string;
  primarySoft: string;
  primaryMuted: string;
  accent: string;
  accentSoft: string;
  text: string;
  textSecondary: string;
  muted: string;
  warning: string;
  warningSoft: string;
  error: string;
  errorSoft: string;
  success: string;
  successSoft: string;
  info: string;
  infoSoft: string;
  tabBar: string;
  tabBarBorder: string;
  overlay: string;
  white: string;
  black: string;
  heroGradientStart: string;
  heroGradientEnd: string;
  shadowColor: string;
  heatmap: [string, string, string, string, string];
  chartPalette: string[];
}

export const darkPalette: ThemePalette = {
  mode: 'dark',
  background: '#0B1020',
  backgroundElevated: '#10172A',
  surface: '#151D30',
  surfaceAlt: '#1B253D',
  surfacePressed: '#212D49',
  border: '#24314F',
  borderSubtle: '#1B253C',
  primary: '#7C5CFC',
  primarySoft: 'rgba(124, 92, 252, 0.16)',
  primaryMuted: '#5B40C9',
  accent: '#36D6B1',
  accentSoft: 'rgba(54, 214, 177, 0.15)',
  text: '#F4F6FA',
  textSecondary: '#C8D0DF',
  muted: '#A2ADC1',
  warning: '#FFB454',
  warningSoft: 'rgba(255, 180, 84, 0.16)',
  error: '#FF647C',
  errorSoft: 'rgba(255, 100, 124, 0.16)',
  success: '#36D6B1',
  successSoft: 'rgba(54, 214, 177, 0.15)',
  info: '#5AA9FF',
  infoSoft: 'rgba(90, 169, 255, 0.16)',
  tabBar: '#0E1426',
  tabBarBorder: '#1E2842',
  overlay: 'rgba(5, 8, 18, 0.72)',
  white: '#FFFFFF',
  black: '#000000',
  heroGradientStart: '#1D1847',
  heroGradientEnd: '#102A3A',
  shadowColor: '#000000',
  heatmap: ['#161F33', '#233B4B', '#276B69', '#2FA38C', '#36D6B1'],
  chartPalette: ['#7C5CFC', '#36D6B1', '#FFB454', '#5AA9FF', '#FF647C', '#B68AFF', '#4CD4E8', '#F28FB0', '#8AD879'],
};

export const lightPalette: ThemePalette = {
  mode: 'light',
  background: '#F5F7FC',
  backgroundElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2FA',
  surfacePressed: '#E4EAF6',
  border: '#DCE3F0',
  borderSubtle: '#E8EDF6',
  primary: '#6645E8',
  primarySoft: 'rgba(102, 69, 232, 0.11)',
  primaryMuted: '#5335C7',
  accent: '#12A88A',
  accentSoft: 'rgba(18, 168, 138, 0.12)',
  text: '#101828',
  textSecondary: '#344054',
  muted: '#5D6B82',
  warning: '#C97B0C',
  warningSoft: 'rgba(201, 123, 12, 0.12)',
  error: '#D63855',
  errorSoft: 'rgba(214, 56, 85, 0.12)',
  success: '#12A88A',
  successSoft: 'rgba(18, 168, 138, 0.12)',
  info: '#2563EB',
  infoSoft: 'rgba(37, 99, 235, 0.11)',
  tabBar: '#FFFFFF',
  tabBarBorder: '#E3E9F4',
  overlay: 'rgba(16, 24, 40, 0.45)',
  white: '#FFFFFF',
  black: '#000000',
  heroGradientStart: '#2A1E68',
  heroGradientEnd: '#10494E',
  shadowColor: '#101828',
  heatmap: ['#EAEEF7', '#CBEFE6', '#7FD8C2', '#34B99B', '#128E74'],
  chartPalette: ['#6645E8', '#12A88A', '#D9820B', '#2563EB', '#D63855', '#8C5CE6', '#0EA5B7', '#DB5488', '#4EA83B'],
};
