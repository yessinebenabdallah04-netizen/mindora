import { StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/ui';
import { colors, layout, radius, spacing, typography } from '@/theme';

type ComposerProps = {
  placeholder: string;
  /** The composer stays read-only until the assistant backend exists. */
  enabled?: boolean;
};

export function Composer({ placeholder, enabled = false }: ComposerProps) {
  return (
    <View style={styles.bar}>
      <TextInput
        editable={enabled}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        accessibilityLabel="Message the assistant"
        accessibilityState={{ disabled: !enabled }}
      />
      <View style={[styles.send, !enabled && styles.sendDisabled]} accessibilityElementsHidden>
        <Icon name="arrow-up" size={18} color={colors.textInverse} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.xxs,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  input: { flex: 1, minHeight: 44, color: colors.textPrimary, ...typography.body },
  send: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.navy900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.3 },
});
