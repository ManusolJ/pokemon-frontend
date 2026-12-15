import { ShowdownSet } from './showdown-set.interface';

export interface ShowdownPaste {
  /** From a `=== [format] Name ===` header, when the paste has one. */
  readonly teamName: string | null;
  /** The Showdown format id in that header, such as `gen9championsvgc2026regmd`. */
  readonly formatShowdownId: string | null;
  readonly sets: readonly ShowdownSet[];
}
