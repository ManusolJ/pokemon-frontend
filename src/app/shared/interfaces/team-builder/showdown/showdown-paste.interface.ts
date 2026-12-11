import { ShowdownSet } from './showdown-set.interface';

export interface ShowdownPaste {
  /** From a `=== [format] Name ===` header, when the paste has one. */
  readonly teamName: string | null;
  readonly sets: readonly ShowdownSet[];
}
