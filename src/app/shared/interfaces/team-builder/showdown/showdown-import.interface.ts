import { TeamDraft } from '@shared/interfaces/team-builder/member/team-draft.interface';

export interface ShowdownImport {
  readonly draft: TeamDraft;
  /** What the paste named but the catalog lacks; the rest of the team is imported without it. */
  readonly warnings: readonly string[];
}
