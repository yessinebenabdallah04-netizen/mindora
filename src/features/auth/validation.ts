/**
 * Form validation for the auth and profile screens. Pure functions, so they are unit tested
 * and shared by every form. Supabase validates again on the server.
 */

export const NAME_MAX_LENGTH = 50;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72; // bcrypt ignores anything longer

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

// Pragmatic check: one @, no spaces, a dot in the domain. The confirmation email is the real test.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Letters from any script, plus spaces, apostrophes, hyphens and periods (e.g. "Anne-Marie", "O'Neil").
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export function validateEmail(email: string): string | undefined {
  const value = normalizeEmail(email);
  if (value === '') return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address, like name@example.com.';
  return undefined;
}

export function validateName(name: string, label: 'First name' | 'Last name'): string | undefined {
  const value = normalizeName(name);
  if (value === '') return `${label} is required.`;
  if (value.length > NAME_MAX_LENGTH) return `${label} must be ${NAME_MAX_LENGTH} characters or fewer.`;
  if (!NAME_PATTERN.test(value)) return `${label} can only contain letters, spaces, hyphens and apostrophes.`;
  return undefined;
}

/** Rules for a new password. Sign-in only checks that a password was typed. */
export function validateNewPassword(password: string): string | undefined {
  if (password === '') return 'Enter a password.';
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return 'Include an uppercase letter, a lowercase letter and a number.';
  }
  return undefined;
}

export function validatePasswordConfirmation(password: string, confirmation: string): string | undefined {
  if (confirmation === '') return 'Confirm your password.';
  if (password !== confirmation) return 'Passwords do not match.';
  return undefined;
}

function compact<Field extends string>(errors: Record<Field, string | undefined>): FieldErrors<Field> {
  const result: FieldErrors<Field> = {};
  for (const [field, message] of Object.entries(errors) as [Field, string | undefined][]) {
    if (message) result[field] = message;
  }
  return result;
}

export function hasErrors(errors: FieldErrors<string>): boolean {
  return Object.keys(errors).length > 0;
}

export type RegisterFields = 'firstName' | 'lastName' | 'email' | 'password' | 'confirmPassword';
export type RegisterValues = Record<RegisterFields, string>;

export function validateRegistration(values: RegisterValues): FieldErrors<RegisterFields> {
  return compact({
    firstName: validateName(values.firstName, 'First name'),
    lastName: validateName(values.lastName, 'Last name'),
    email: validateEmail(values.email),
    password: validateNewPassword(values.password),
    confirmPassword: validatePasswordConfirmation(values.password, values.confirmPassword),
  });
}

export type LoginFields = 'email' | 'password';

export function validateLogin(values: Record<LoginFields, string>): FieldErrors<LoginFields> {
  return compact({
    email: validateEmail(values.email),
    password: values.password === '' ? 'Enter your password.' : undefined,
  });
}

export type ProfileFields = 'firstName' | 'lastName' | 'email';

export function validateProfile(values: Record<ProfileFields, string>): FieldErrors<ProfileFields> {
  return compact({
    firstName: validateName(values.firstName, 'First name'),
    lastName: validateName(values.lastName, 'Last name'),
    email: validateEmail(values.email),
  });
}

export type ChangePasswordFields = 'currentPassword' | 'password' | 'confirmPassword';

export function validatePasswordChange(
  values: Record<ChangePasswordFields, string>,
): FieldErrors<ChangePasswordFields> {
  const errors = compact({
    currentPassword: values.currentPassword === '' ? 'Enter your current password.' : undefined,
    password: validateNewPassword(values.password),
    confirmPassword: validatePasswordConfirmation(values.password, values.confirmPassword),
  });
  if (!errors.password && values.currentPassword !== '' && values.password === values.currentPassword) {
    errors.password = 'Choose a password different from your current one.';
  }
  return errors;
}

export type ResetPasswordFields = 'password' | 'confirmPassword';

export function validatePasswordReset(
  values: Record<ResetPasswordFields, string>,
): FieldErrors<ResetPasswordFields> {
  return compact({
    password: validateNewPassword(values.password),
    confirmPassword: validatePasswordConfirmation(values.password, values.confirmPassword),
  });
}
