/**
 * The moves a form can learn in a game. `fallback` is true when the game has no learnset for it
 * yet and the list is its learnset from every game instead.
 */
export interface GameLearnset {
  moveIds: number[];
  fallback: boolean;
}
