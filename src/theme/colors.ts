/**
 * MINDORA colour palette.
 * Soft neutral surfaces with deep navy and purple accents.
 * Gradients are reserved for a few brand moments (see `gradients`).
 */
export const colors = {
  navy900: '#141B3C',
  navy700: '#26305E',
  navy500: '#3E4A7D',
  purple600: '#5B4BC4',
  purple500: '#7363D6',
  purple100: '#ECE9FB',
  purple50: '#F5F3FD',

  background: '#F7F7FB',
  surface: '#FFFFFF',
  border: '#E7E7EF',

  textPrimary: '#141B3C',
  textSecondary: '#5C6280',
  textMuted: '#8B90A8',
  textInverse: '#FFFFFF',

  success: '#2F9E77',
  successSoft: '#E5F5EF',
  warning: '#C98A1B',
  warningSoft: '#FBF2E1',
  danger: '#B4363C',
  dangerSoft: '#FBEBEC',
} as const;

export const gradients = {
  brand: [colors.navy700, colors.purple600],
  soft: [colors.purple50, colors.surface],
} as const satisfies Record<string, readonly [string, string]>;

export type ColorName = keyof typeof colors;
