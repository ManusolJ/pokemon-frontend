import { TeamMember } from './team-member.interface';

export interface TeamDraft {
  readonly name: string;
  readonly isPrivate: boolean;
  readonly members: ReadonlyArray<TeamMember | null>;
  readonly sourceId: number | null;
  /** Version of the saved team the draft was loaded from; null for a new or copied draft. */
  readonly sourceVersion: number | null;
}
