import { SeedStatusFilter } from './seed-status.interface';

export interface SeedLogFilter {
  id?: number;
  status?: SeedStatusFilter;
  triggeredBy?: string;
  triggeredByExact?: string;
  dateFrom?: string;
  dateTo?: string;
}
