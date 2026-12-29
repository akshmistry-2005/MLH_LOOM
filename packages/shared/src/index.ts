/**
 * Shared API & Domain Contract for LOOM.
 * Zero circular imports — all enums live in sceneDsl.ts.
 */

export * from './gemma';
export * from './sceneDsl';
export * from './goals';

/**
 * Palette tokens from Stitch project 15937979491095774562
 */
export const STITCH_COLORS = {
  primary: '#004C4F',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D2EFF0',
  onPrimaryContainer: '#003739',
  secondary: '#426655',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D7EDE0',
  onSecondaryContainer: '#1A3B2B',
  tertiary: '#316387',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#DBEAF7',
  onTertiaryContainer: '#0D3552',
  butterYellow: '#F3E3B4',
  onButterYellow: '#3B2F0E',
  chalkboard: '#2C4A3E',
  onChalkboard: '#FAF5EA',
  woodDesk: '#D9BC94',
  onWoodDesk: '#3A2714',
  background: '#FAF5EA',
  onBackground: '#143B3D',
  surface: '#FAF5EA',
  surfaceContainerLowest: '#FFFDF8',
  surfaceContainerLow: '#F5EFE2',
  surfaceContainer: '#EDE6D6',
  surfaceContainerHigh: '#E4DCC9',
  onSurface: '#143B3D',
  onSurfaceVariant: '#3E5D5F',
  outline: '#6E8586',
  outlineVariant: '#C9D3D0',
  error: '#B33A3A',
  onError: '#FFFFFF',
  errorContainer: '#FBE4E4',
  onErrorContainer: '#691919',
} as const;
