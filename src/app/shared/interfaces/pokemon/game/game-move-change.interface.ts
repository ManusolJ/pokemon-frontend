/** How a move differs in a game. A `null` field is unchanged. */
export interface GameMoveChange {
  moveName: string;
  power: number | null;
  accuracy: number | null;
  pp: number | null;
  effectChance: number | null;
  typeName: string | null;
  shortEffect: string | null;
}
