import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';

import {
  toSlug,
  showdownName,
  pokeapiFormName,
  toShowdownPaste,
  parseShowdownPaste,
  showdownSpeciesName,
} from './showdown.util';

/** Pastes as Showdown's teambuilder exports them, and the text the builder exports back. */
describe('Showdown paste', () => {
  const VGC_PASTE = `=== [gen9vgc2025regh] Builds/Sun Room ===

Flutter Mane @ Booster Energy
Ability: Protosynthesis
Level: 50
Tera Type: Fairy
EVs: 4 HP / 252 SpA / 252 Spe
Timid Nature
IVs: 0 Atk
- Moonblast
- Shadow Ball
- Protect
- Icy Wind

Big Hands (Iron Hands) (M) @ Assault Vest
Ability: Quark Drive
Shiny: Yes
EVs: 252 HP / 252 Atk / 4 SpD
Adamant Nature
- Fake Out
- Drain Punch
- Wild Charge
- Hidden Power [Fire]
`;

  describe('parseShowdownPaste', () => {
    it('reads every field of a set', () => {
      const { sets } = parseShowdownPaste(VGC_PASTE);

      expect(sets[0]).toEqual({
        species: 'Flutter Mane',
        nickname: null,
        item: 'Booster Energy',
        ability: 'Protosynthesis',
        level: 50,
        shiny: false,
        teraType: 'Fairy',
        nature: 'Timid',
        evs: { hp: 4, specialAttack: 252, speed: 252 },
        ivs: { attack: 0 },
        moves: ['Moonblast', 'Shadow Ball', 'Protect', 'Icy Wind'],
      });
    });

    it('separates nickname, species, gender and item on the first line', () => {
      const set = parseShowdownPaste(VGC_PASTE).sets[1];

      expect(set.species).toBe('Iron Hands');
      expect(set.nickname).toBe('Big Hands');
      expect(set.item).toBe('Assault Vest');
      expect(set.shiny).toBe(true);
      expect(set.level).toBeNull();
    });

    it('drops the type from Hidden Power', () => {
      expect(parseShowdownPaste(VGC_PASTE).sets[1].moves).toContain('Hidden Power');
    });

    it('takes the team name from the header, without format or folder', () => {
      expect(parseShowdownPaste(VGC_PASTE).teamName).toBe('Sun Room');
    });

    it('has no team name without a header', () => {
      expect(parseShowdownPaste('Pikachu\n- Thunderbolt').teamName).toBeNull();
    });

    it('reads the Showdown format id from the header', () => {
      const paste = parseShowdownPaste('=== [gen9championsvgc2026regmd] Box/Rain ===\n\nPikachu');
      expect(paste.formatShowdownId).toBe('gen9championsvgc2026regmd');
      expect(paste.teamName).toBe('Rain');
      expect(parseShowdownPaste('=== Rain ===\n\nPikachu').formatShowdownId).toBeNull();
    });

    it('reads only the first team of a backup', () => {
      const backup = '=== [gen9ou] One ===\n\nPikachu\n\n=== [gen9ou] Two ===\n\nEevee\n';
      const paste = parseShowdownPaste(backup);

      expect(paste.teamName).toBe('One');
      expect(paste.sets.map((set) => set.species)).toEqual(['Pikachu']);
    });

    it('accepts Windows line endings and a bare species', () => {
      const { sets } = parseShowdownPaste('Garchomp\r\n- Earthquake\r\n\r\nRotom-Wash (F)\r\n');

      expect(sets.map((set) => set.species)).toEqual(['Garchomp', 'Rotom-Wash']);
      expect(sets[0].moves).toEqual(['Earthquake']);
    });

    it('keeps stats within the games’ limits', () => {
      const [set] = parseShowdownPaste('Mew\nLevel: 250\nEVs: 300 HP\nIVs: 40 Spe').sets;

      expect(set.level).toBe(100);
      expect(set.evs).toEqual({ hp: 252 });
      expect(set.ivs).toEqual({ speed: 31 });
    });

    it('finds nothing in text that has no sets', () => {
      expect(parseShowdownPaste('  \n\n ').sets).toEqual([]);
    });
  });

  describe('names', () => {
    it('slugs Showdown names the way PokéAPI spells them', () => {
      expect(toSlug('Mr. Mime')).toBe('mr-mime');
      expect(toSlug('Farfetch’d')).toBe('farfetchd');
      expect(toSlug('Type: Null')).toBe('type-null');
      expect(toSlug('Flabébé')).toBe('flabebe');
      expect(toSlug("King's Rock")).toBe('kings-rock');
      expect(toSlug('U-turn')).toBe('u-turn');
    });

    it('maps Showdown forms to the PokéAPI form', () => {
      expect(pokeapiFormName('Landorus')).toBe('landorus-incarnate');
      expect(pokeapiFormName('Indeedee-F')).toBe('indeedee-female');
      expect(pokeapiFormName('Ogerpon-Wellspring')).toBe('ogerpon-wellspring-mask');
      expect(pokeapiFormName('Landorus-Therian')).toBe('landorus-therian');
    });

    it('names PokéAPI forms the way Showdown does', () => {
      expect(showdownSpeciesName('landorus-incarnate', 'landorus')).toBe('Landorus');
      expect(showdownSpeciesName('landorus-therian', 'landorus')).toBe('Landorus-Therian');
      expect(showdownSpeciesName('iron-hands', 'iron-hands')).toBe('Iron Hands');
      expect(showdownSpeciesName('chi-yu', 'chi-yu')).toBe('Chi-Yu');
      expect(showdownSpeciesName('urshifu-rapid-strike', 'urshifu')).toBe('Urshifu-Rapid-Strike');
      expect(showdownSpeciesName('tauros-paldea-aqua-breed', 'tauros')).toBe('Tauros-Paldea-Aqua');
    });

    it('keeps the punctuation of moves and items', () => {
      expect(showdownName('u-turn')).toBe('U-turn');
      expect(showdownName('kings-rock')).toBe("King's Rock");
      expect(showdownName('beads-of-ruin')).toBe('Beads of Ruin');
      expect(showdownName('light-that-burns-the-sky')).toBe('Light That Burns the Sky');
      expect(showdownName('choice-scarf')).toBe('Choice Scarf');
    });

    it('reads back every form name it writes', () => {
      const forms: Array<[string, string]> = [
        ['landorus-incarnate', 'landorus'],
        ['indeedee-female', 'indeedee'],
        ['necrozma-dusk', 'necrozma'],
        ['ogerpon-hearthflame-mask', 'ogerpon'],
        ['rotom-wash', 'rotom'],
        ['mr-mime-galar', 'mr-mime'],
      ];
      for (const [form, species] of forms) {
        expect(pokeapiFormName(showdownSpeciesName(form, species))).toBe(form);
      }
    });
  });

  describe('toShowdownPaste', () => {
    const member = (overrides: Partial<TeamMember>): TeamMember =>
      ({
        name: 'flutter-mane',
        species: { name: 'flutter-mane' },
        nickname: '',
        level: 50,
        shiny: false,
        item: { id: 1, name: 'booster-energy', spriteUrl: '' },
        ability: { id: 1, name: 'protosynthesis' },
        nature: { id: 1, name: 'timid', increasedStat: 'SPEED', decreasedStat: 'ATTACK' },
        teraType: { id: 18, name: 'fairy' },
        evs: { hp: 4, attack: 0, defense: 0, specialAttack: 252, specialDefense: 0, speed: 252 },
        ivs: { hp: 31, attack: 0, defense: 31, specialAttack: 31, specialDefense: 31, speed: 31 },
        moves: [
          { id: 1, name: 'moonblast' },
          { id: 2, name: 'shadow-ball' },
          null,
          { id: 3, name: 'protect' },
        ],
        ...overrides,
      }) as TeamMember;

    it('writes a set in Showdown’s order, leaving out defaults', () => {
      expect(toShowdownPaste([member({})])).toBe(
        [
          'Flutter Mane @ Booster Energy',
          'Ability: Protosynthesis',
          'Level: 50',
          'Tera Type: Fairy',
          'EVs: 4 HP / 252 SpA / 252 Spe',
          'Timid Nature',
          'IVs: 0 Atk',
          '- Moonblast',
          '- Shadow Ball',
          '- Protect',
        ].join('\n'),
      );
    });

    it('heads the paste with the format and leaves out the format’s own level', () => {
      const paste = toShowdownPaste([member({ teraType: null })], {
        formatShowdownId: 'gen9championsvgc2026regmd',
        teamName: '  ',
        defaultLevel: 50,
      });

      expect(paste.split('\n').slice(0, 4)).toEqual([
        '=== [gen9championsvgc2026regmd] Untitled ===',
        '',
        'Flutter Mane @ Booster Energy',
        'Ability: Protosynthesis',
      ]);
    });

    it('writes the nickname before the species and skips empty slots', () => {
      const paste = toShowdownPaste([
        null,
        member({ nickname: 'Ghosty', item: null, level: 100, shiny: true }),
        null,
      ]);

      expect(paste.split('\n').slice(0, 3)).toEqual([
        'Ghosty (Flutter Mane)',
        'Ability: Protosynthesis',
        'Shiny: Yes',
      ]);
    });

    it('separates sets with a blank line', () => {
      const paste = toShowdownPaste([
        member({}),
        member({ name: 'chi-yu', species: { name: 'chi-yu' } } as Partial<TeamMember>),
      ]);

      expect(paste.split('\n\n').map((set) => set.split('\n')[0])).toEqual([
        'Flutter Mane @ Booster Energy',
        'Chi-Yu @ Booster Energy',
      ]);
    });

    it('is read back as the same set', () => {
      const [set] = parseShowdownPaste(toShowdownPaste([member({ nickname: 'Ghosty' })])).sets;

      expect(set).toEqual({
        species: 'Flutter Mane',
        nickname: 'Ghosty',
        item: 'Booster Energy',
        ability: 'Protosynthesis',
        level: 50,
        shiny: false,
        teraType: 'Fairy',
        nature: 'Timid',
        evs: { hp: 4, specialAttack: 252, speed: 252 },
        ivs: { attack: 0 },
        moves: ['Moonblast', 'Shadow Ball', 'Protect'],
      });
    });
  });
});
