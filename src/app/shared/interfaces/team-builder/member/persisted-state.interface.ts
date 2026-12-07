import { TeamMember } from './team-member.interface';

export interface PersistedState {
  readonly teamName: string;
  readonly isPrivate: boolean;
  readonly activeIndex: number | null;
  readonly members: ReadonlyArray<TeamMember | null>;
  readonly sourceTeamId: number | null;
  /** Absent in drafts persisted before versioning. */
  readonly sourceTeamVersion?: number | null;
  /** Whether the draft has edits its saved team lacks. Absent in drafts persisted before it. */
  readonly unsaved?: boolean;
}
