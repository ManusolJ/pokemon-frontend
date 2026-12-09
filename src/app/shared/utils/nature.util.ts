import { NatureRead } from '@shared/interfaces/pokemon/nature/nature-read.interface';
import { StatName } from '@shared/interfaces/pokemon/nature/stat-name.interface';

/** The stat a nature raises and the one it lowers. */
export interface NatureEffect {
  readonly up: StatName;
  readonly down: StatName;
}

/**
 * What a nature does to stats, or `null` when it does nothing: no nature picked, or one of the
 * five neutral natures, which the API sends with both stats `null`.
 */
export function natureEffect(nature: NatureRead | null | undefined): NatureEffect | null {
  if (!nature) {
    return null;
  }
  const { increasedStat: up, decreasedStat: down } = nature;
  return up === null || down === null || up === down ? null : { up, down };
}
