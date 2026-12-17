import { useState, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type TextFieldProps = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  label: string;
  error?: string;
  hint?: string;
  /** Renders a password field with a show/hide toggle. */
  secure?: boolean;
  ref?: Ref<TextInputInstance>;
};

/** Labelled input with inline validation message, matching the MINDORA design system. */
export function TextField({
  label,
  error,
  hint,
  secure = false,
  onFocus,
  onBlur,
  ref,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const message = error ?? hint;

  return (
    <View style={styles.container}>
      <AppText variant="caption" style={styles.label} nativeID={`${label}-label`}>
        {label}
      </AppText>
      <View style={[styles.field, focused && styles.focused, error ? styles.invalid : null]}>
        <TextInput
          ref={ref}
          style={styles.input}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secure && !revealed}
          accessibilityLabel={label}
          accessibilityLabelledBy={`${label}-label`}
          accessibilityHint={error}
          aria-invalid={error ? true : undefined}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            onPress={() => setRevealed((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            hitSlop={spacing.xs}
            style={styles.toggle}
          >
            <Icon name={revealed ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {message ? (
        <AppText
          variant="caption"
          style={error ? styles.errorText : undefined}
          tone={error ? undefined : 'muted'}
          accessibilityLiveRegion={error ? 'polite' : undefined}
        >
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xxs + 2 },
  label: { color: colors.textSecondary, fontWeight: '600' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  focused: { borderColor: colors.purple500 },
  invalid: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  input: {
    flex: 1,
    ...typography.body,
    lineHeight: undefined,
    color: colors.textPrimary,
    paddingVertical: spacing.sm,
  },
  toggle: { paddingLeft: spacing.xs },
  errorText: { color: colors.danger },
});
