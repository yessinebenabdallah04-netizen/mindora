import { Platform, type ViewStyle } from 'react-native';

import { colors } from './colors';

/** A single, soft elevation used for cards. */
export const cardShadow: ViewStyle = Platform.select<ViewStyle>({
  ios: {
    shadowColor: colors.navy900,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 2 },
  default: { boxShadow: '0px 6px 16px rgba(20, 27, 60, 0.06)' },
});
