import { SeedStatus } from './seed-status.interface';

export interface SeedLogRead {
  id: number;
  status: SeedStatus;
  triggeredBy: string;
  startedAt: string;
  completedAt: string | null;
  entriesAdded: number;
  errors: number;
}
