import { CHAMPIONS_MAX_PP } from '@shared/constants/game.constants';
import { displayName } from '@shared/utils/display-name.util';

import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { GameMoveChange } from '@shared/interfaces/pokemon/game/game-move-change.interface';

/** One number or label that differs in Champions, shown as "before → after". */
export interface MoveDifference {
  readonly label: string;
  readonly before: string;
  readonly after: string;
}

/**
 * How a move differs in Champions: its stored change, plus the 20 PP cap Champions applies to
 * every move. Fields equal to the Scarlet/Violet value are left out.
 */
export function championsDifferences(
  move: Pick<MoveRead, 'power' | 'accuracy' | 'pp' | 'effectChance' | 'type'>,
  change: GameMoveChange | null,
): readonly MoveDifference[] {
  const differences: MoveDifference[] = [];
  const add = (label: string, before: string, after: string) => {
    if (before !== after) {
      differences.push({ label, before, after });
    }
  };
  const percent = (value: number | null | undefined) => (value ? `${value}%` : '—');
  const plain = (value: number | null | undefined) => (value ? String(value) : '—');

  const pp = change?.pp ?? Math.min(move.pp, CHAMPIONS_MAX_PP);

  if (change?.power != null) add('Power', plain(move.power), plain(change.power));
  if (change?.accuracy != null) add('Accuracy', percent(move.accuracy), percent(change.accuracy));
  add('PP', String(move.pp), String(pp));
  if (change?.effectChance != null)
    add('Effect rate', percent(move.effectChance), percent(change.effectChance));
  if (change?.typeName != null)
    add('Type', displayName(move.type.name), displayName(change.typeName));

  return differences;
}
