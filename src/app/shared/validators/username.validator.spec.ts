import { FormControl } from '@angular/forms';

import { usernameCharacters } from './username.validator';

describe('usernameCharacters', () => {
  it('accepts letters, digits, dots, hyphens and underscores', () => {
    for (const name of ['ash', 'Ash_Ketchum', 'red.blue', 'mr-mime']) {
      expect(new FormControl(name, usernameCharacters()).valid).toBe(true);
    }
  });

  it('refuses an @, whitespace and look-alike characters', () => {
    for (const name of ['ash@kanto', ' ash', 'ash ketchum', 'ash\u200b', '\u0430sh']) {
      expect(new FormControl(name, usernameCharacters()).hasError('usernameCharacters')).toBe(true);
    }
  });

  it('leaves an empty value to the required validator', () => {
    expect(new FormControl('', usernameCharacters()).valid).toBe(true);
  });

  it('accepts an existing username that predates the rule while it is unchanged', () => {
    const control = new FormControl(
      'ash@kanto',
      usernameCharacters(() => 'ash@kanto'),
    );
    expect(control.valid).toBe(true);

    control.setValue('misty@cerulean');
    expect(control.hasError('usernameCharacters')).toBe(true);
  });
});
