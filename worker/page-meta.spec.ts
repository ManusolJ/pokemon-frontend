import { describe, expect, it } from 'vitest';

import { MoveRead } from '../src/app/shared/interfaces/pokemon/move/move-read.interface';
import { PokemonRead } from '../src/app/shared/interfaces/pokemon/pokemon/pokemon-read.interface';

import { moveMeta, pokemonMeta } from './page-meta';

describe('page meta', () => {
  it('gives a Pokémon page the title and description the app sets, and its canonical URL', () => {
    const pokemon = {
      name: 'garchomp',
      primaryType: { id: 16, name: 'dragon' },
      secondaryType: { id: 5, name: 'ground' },
      baseHp: 108,
      baseAtk: 130,
      baseDef: 95,
      baseSpAtk: 80,
      baseSpDef: 85,
      baseSpeed: 102,
      abilities: [{ slot: 1, isHidden: false, ability: { id: 8, name: 'sand-veil' } }],
    } as unknown as PokemonRead;

    const meta = pokemonMeta('garchomp', pokemon);

    expect(meta.title).toBe('Garchomp: base stats, abilities and moves · PokeTeam Builder');
    expect(meta.description).toContain('Dragon/Ground type');
    expect(meta.description.length).toBeLessThanOrEqual(160);
    expect(meta.canonical).toBe('https://pokemon-team-builder.com/pokedex/pokemon/garchomp');
  });

  it('gives a move page its own title and canonical URL', () => {
    const move = {
      name: 'swords-dance',
      type: { id: 1, name: 'normal' },
      category: 'STATUS',
      power: null,
      accuracy: null,
      pp: 20,
      shortEffect: "Raises the user's Attack by two stages.",
    } as unknown as MoveRead;

    const meta = moveMeta('swords-dance', move);

    expect(meta.title).toBe('Swords Dance: power, accuracy and effect · PokeTeam Builder');
    expect(meta.description).toBe(
      "Swords Dance: Normal-type status move. 20 PP. Raises the user's Attack by two stages.",
    );
    expect(meta.canonical).toBe('https://pokemon-team-builder.com/pokedex/moves/swords-dance');
  });
});
