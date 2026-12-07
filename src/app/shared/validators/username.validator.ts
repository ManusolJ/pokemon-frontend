import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { USERNAME_PATTERN } from '@shared/constants/auth.constants';

/**
 * Fails with `usernameCharacters` when the value uses anything outside {@link USERNAME_PATTERN}.
 *
 * Pass `current` on forms that edit an existing account: a username chosen before the rule
 * existed stays valid while it is left unchanged, so its owner can still save other fields.
 */
export function usernameCharacters(current?: () => string | null | undefined): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (typeof value !== 'string' || value.length === 0) {
      return null;
    }
    if (current && value === current()) {
      return null;
    }
    return USERNAME_PATTERN.test(value) ? null : { usernameCharacters: true };
  };
}
