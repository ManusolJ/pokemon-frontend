import { maxUtf8Bytes, passwordMatchValidator } from './password.validator';

import { FormControl, FormGroup } from '@angular/forms';

/**
 * The confirmation must match the password, and a password must fit in bcrypt's 72-byte input,
 * which counts UTF-8 bytes rather than characters.
 */
describe('password validators', () => {
  describe('passwordMatchValidator', () => {
    const form = (password: string, confirmPassword: string) =>
      new FormGroup(
        { password: new FormControl(password), confirmPassword: new FormControl(confirmPassword) },
        { validators: passwordMatchValidator() },
      );

    it('accepts a confirmation that matches the password', () => {
      expect(form('pikachu-123', 'pikachu-123').valid).toBe(true);
    });

    it('flags a confirmation that differs from the password', () => {
      const group = form('pikachu-123', 'Pikachu-123');

      expect(group.errors).toEqual({ passwordMismatch: true });
    });

    it('checks again when either field changes', () => {
      const group = form('pikachu-123', 'pikachu-123');

      group.controls.confirmPassword.setValue('raichu-456');
      expect(group.hasError('passwordMismatch')).toBe(true);

      group.controls.password.setValue('raichu-456');
      expect(group.valid).toBe(true);
    });

    it('compares the fields named by the caller', () => {
      const group = new FormGroup(
        { newPassword: new FormControl('eevee'), repeat: new FormControl('vaporeon') },
        { validators: passwordMatchValidator('newPassword', 'repeat') },
      );

      expect(group.hasError('passwordMismatch')).toBe(true);

      group.controls.repeat.setValue('eevee');
      expect(group.valid).toBe(true);
    });
  });

  describe('maxUtf8Bytes', () => {
    const LIMIT = 72;
    const control = (value: unknown) => new FormControl(value, maxUtf8Bytes(LIMIT));

    it('accepts a password of exactly 72 bytes', () => {
      expect(control('a'.repeat(72)).valid).toBe(true);
    });

    it('refuses a password one byte over, reporting the limit and the size', () => {
      expect(control('a'.repeat(73)).errors).toEqual({ maxBytes: { limit: 72, actual: 73 } });
    });

    it('counts two bytes for each accented letter', () => {
      expect(control('é'.repeat(36)).valid).toBe(true);
      expect(control('é'.repeat(37)).errors).toEqual({ maxBytes: { limit: 72, actual: 74 } });
    });

    it('counts four bytes for each emoji', () => {
      expect(control('😀'.repeat(18)).valid).toBe(true);
      expect(control('😀'.repeat(19)).errors).toEqual({ maxBytes: { limit: 72, actual: 76 } });
    });

    it('refuses a password that is 72 characters long but more than 72 bytes', () => {
      const password = 'a'.repeat(71) + 'é';

      expect(password.length).toBe(72);
      expect(control(password).errors).toEqual({ maxBytes: { limit: 72, actual: 73 } });
    });

    it('leaves empty and non-text values to other validators', () => {
      expect(control('').valid).toBe(true);
      expect(control(null).valid).toBe(true);
      expect(control(123).valid).toBe(true);
    });
  });
});
