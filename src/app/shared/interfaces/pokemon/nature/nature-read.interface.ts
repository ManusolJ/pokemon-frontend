import { StatName } from './stat-name.interface';

export interface NatureRead {
  id: number;
  name: string;
  /** `null`, together with `decreasedStat`, for the five neutral natures. */
  increasedStat: StatName | null;
  decreasedStat: StatName | null;
}
