import { describe, expect, it } from '@jest/globals';

import {
  hasErrors,
  normalizeEmail,
  validateEmail,
  validateLogin,
  validateName,
  validateNewPassword,
  validatePasswordChange,
  validatePasswordReset,
  validateProfile,
  validateRegistration,
} from '../validation';

const validRegistration = {
  firstName: 'Amira',
  lastName: 'Ben Salah',
  email: 'amira@example.com',
  password: 'Str0ngPass',
  confirmPassword: 'Str0ngPass',
};

describe('registration validation', () => {
  it('accepts a complete, valid form', () => {
    expect(validateRegistration(validRegistration)).toEqual({});
  });

  it('requires every field', () => {
    const errors = validateRegistration({ firstName: '', lastName: ' ', email: '', password: '', confirmPassword: '' });
    expect(errors).toEqual({
      firstName: 'First name is required.',
      lastName: 'Last name is required.',
      email: 'Enter your email address.',
      password: 'Enter a password.',
      confirmPassword: 'Confirm your password.',
    });
    expect(hasErrors(errors)).toBe(true);
  });

  it('rejects mismatched passwords', () => {
    expect(validateRegistration({ ...validRegistration, confirmPassword: 'Str0ngPas' }).confirmPassword).toBe(
      'Passwords do not match.',
    );
  });

  it('rejects malformed emails', () => {
    for (const email of ['amira', 'amira@', 'amira@example', 'am ira@example.com', '@example.com']) {
      expect(validateEmail(email)).toBe('Enter a valid email address, like name@example.com.');
    }
    expect(validateEmail('  Amira@Example.COM ')).toBeUndefined();
    expect(normalizeEmail('  Amira@Example.COM ')).toBe('amira@example.com');
  });

  it('accepts international names and rejects digits or overly long names', () => {
    expect(validateName("Anne-Marie O'Neil", 'First name')).toBeUndefined();
    expect(validateName('Yassine', 'First name')).toBeUndefined();
    expect(validateName('Zoë', 'Last name')).toBeUndefined();
    expect(validateName('ياسين', 'First name')).toBeUndefined();
    expect(validateName('R2D2', 'First name')).toMatch(/can only contain letters/);
    expect(validateName('a'.repeat(51), 'Last name')).toBe('Last name must be 50 characters or fewer.');
  });

  it('enforces password strength rules', () => {
    expect(validateNewPassword('Short1')).toBe('Use at least 8 characters.');
    expect(validateNewPassword('alllowercase1')).toMatch(/uppercase letter/);
    expect(validateNewPassword('ALLUPPERCASE1')).toMatch(/lowercase letter/);
    expect(validateNewPassword('NoDigitsHere')).toMatch(/number/);
    expect(validateNewPassword(`Aa1${'x'.repeat(70)}`)).toBe('Use 72 characters or fewer.');
    expect(validateNewPassword('Str0ngPass')).toBeUndefined();
  });
});

describe('login validation', () => {
  it('requires an email and a password', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'Enter your email address.',
      password: 'Enter your password.',
    });
  });

  it('does not apply new-password rules to sign in', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });
});

describe('profile and password forms', () => {
  it('validates profile edits', () => {
    expect(validateProfile({ firstName: 'Amira', lastName: 'B', email: 'amira@example.com' })).toEqual({});
    expect(validateProfile({ firstName: '', lastName: 'B', email: 'nope' })).toEqual({
      firstName: 'First name is required.',
      email: 'Enter a valid email address, like name@example.com.',
    });
  });

  it('requires the current password and a different new one', () => {
    expect(validatePasswordChange({ currentPassword: '', password: 'Str0ngPass', confirmPassword: 'Str0ngPass' })).toEqual({
      currentPassword: 'Enter your current password.',
    });
    expect(
      validatePasswordChange({ currentPassword: 'Str0ngPass', password: 'Str0ngPass', confirmPassword: 'Str0ngPass' })
        .password,
    ).toBe('Choose a password different from your current one.');
  });

  it('validates the reset form', () => {
    expect(validatePasswordReset({ password: 'Str0ngPass', confirmPassword: 'Str0ngPass' })).toEqual({});
    expect(validatePasswordReset({ password: 'weak', confirmPassword: 'other' })).toEqual({
      password: 'Use at least 8 characters.',
      confirmPassword: 'Passwords do not match.',
    });
  });
});
