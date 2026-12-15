import { STATS, LEVEL_MAX, LEVEL_MIN, EV_PER_STAT_MAX } from '@shared/constants/stat.constants';

import { TeamMember } from '@shared/interfaces/team-builder/member/team-member.interface';
import { StatKey } from '@shared/interfaces/team-builder/stats/stat-key.interface';
import { StatSpread } from '@shared/interfaces/team-builder/stats/stat-spread.interface';
import { ShowdownSet } from '@shared/interfaces/team-builder/showdown/showdown-set.interface';
import { ShowdownPaste } from '@shared/interfaces/team-builder/showdown/showdown-paste.interface';

import { displayName } from './display-name.util';

const IV_MAX = 31;

/**
 * Forms whose Showdown name doesn't follow from the PokéAPI one: default forms PokéAPI names
 * after the form (Showdown uses the bare species) and forms the two spell differently.
 */
const FORM_NAMES: ReadonlyArray<readonly [showdown: string, pokeapi: string]> = [
  ['Landorus', 'landorus-incarnate'],
  ['Thundurus', 'thundurus-incarnate'],
  ['Tornadus', 'tornadus-incarnate'],
  ['Enamorus', 'enamorus-incarnate'],
  ['Urshifu', 'urshifu-single-strike'],
  ['Indeedee', 'indeedee-male'],
  ['Indeedee-F', 'indeedee-female'],
  ['Meowstic', 'meowstic-male'],
  ['Meowstic-F', 'meowstic-female'],
  ['Basculegion', 'basculegion-male'],
  ['Basculegion-F', 'basculegion-female'],
  ['Oinkologne', 'oinkologne-male'],
  ['Oinkologne-F', 'oinkologne-female'],
  ['Toxtricity', 'toxtricity-amped'],
  ['Palafin', 'palafin-zero'],
  ['Dudunsparce', 'dudunsparce-two-segment'],
  ['Maushold', 'maushold-family-of-three'],
  ['Maushold-Four', 'maushold-family-of-four'],
  ['Tatsugiri', 'tatsugiri-curly'],
  ['Squawkabilly', 'squawkabilly-green-plumage'],
  ['Squawkabilly-Blue', 'squawkabilly-blue-plumage'],
  ['Squawkabilly-Yellow', 'squawkabilly-yellow-plumage'],
  ['Squawkabilly-White', 'squawkabilly-white-plumage'],
  ['Keldeo', 'keldeo-ordinary'],
  ['Giratina', 'giratina-altered'],
  ['Shaymin', 'shaymin-land'],
  ['Deoxys', 'deoxys-normal'],
  ['Meloetta', 'meloetta-aria'],
  ['Darmanitan', 'darmanitan-standard'],
  ['Darmanitan-Galar', 'darmanitan-galar-standard'],
  ['Pumpkaboo', 'pumpkaboo-average'],
  ['Gourgeist', 'gourgeist-average'],
  ['Zygarde', 'zygarde-50'],
  ['Oricorio', 'oricorio-baile'],
  ['Lycanroc', 'lycanroc-midday'],
  ['Wishiwashi', 'wishiwashi-solo'],
  ['Minior', 'minior-red-meteor'],
  ['Mimikyu', 'mimikyu-disguised'],
  ['Morpeko', 'morpeko-full-belly'],
  ['Wormadam', 'wormadam-plant'],
  ['Basculin', 'basculin-red-striped'],
  ['Aegislash', 'aegislash-shield'],
  ['Eiscue', 'eiscue-ice'],
  ['Necrozma-Dusk-Mane', 'necrozma-dusk'],
  ['Necrozma-Dawn-Wings', 'necrozma-dawn'],
  ['Ogerpon-Wellspring', 'ogerpon-wellspring-mask'],
  ['Ogerpon-Hearthflame', 'ogerpon-hearthflame-mask'],
  ['Ogerpon-Cornerstone', 'ogerpon-cornerstone-mask'],
  ['Tauros-Paldea-Combat', 'tauros-paldea-combat-breed'],
  ['Tauros-Paldea-Blaze', 'tauros-paldea-blaze-breed'],
  ['Tauros-Paldea-Aqua', 'tauros-paldea-aqua-breed'],
];

const SHOWDOWN_TO_POKEAPI = new Map(
  FORM_NAMES.map(([showdown, pokeapi]) => [toSlug(showdown), pokeapi]),
);
const POKEAPI_TO_SHOWDOWN = new Map(FORM_NAMES.map(([showdown, pokeapi]) => [pokeapi, showdown]));

/** Species whose name has punctuation or a hyphen that title-casing the slug would lose. */
const SPECIES_NAMES: ReadonlyMap<string, string> = new Map([
  ['ho-oh', 'Ho-Oh'],
  ['porygon-z', 'Porygon-Z'],
  ['chi-yu', 'Chi-Yu'],
  ['chien-pao', 'Chien-Pao'],
  ['ting-lu', 'Ting-Lu'],
  ['wo-chien', 'Wo-Chien'],
  ['jangmo-o', 'Jangmo-o'],
  ['hakamo-o', 'Hakamo-o'],
  ['kommo-o', 'Kommo-o'],
  ['nidoran-f', 'Nidoran-F'],
  ['nidoran-m', 'Nidoran-M'],
  ['mr-mime', 'Mr. Mime'],
  ['mime-jr', 'Mime Jr.'],
  ['mr-rime', 'Mr. Rime'],
  ['type-null', 'Type: Null'],
  ['farfetchd', 'Farfetch’d'],
  ['sirfetchd', 'Sirfetch’d'],
  ['flabebe', 'Flabébé'],
]);

/** Moves, items and abilities whose Showdown spelling keeps a hyphen or apostrophe. */
const OTHER_NAMES: ReadonlyMap<string, string> = new Map([
  ['u-turn', 'U-turn'],
  ['will-o-wisp', 'Will-O-Wisp'],
  ['double-edge', 'Double-Edge'],
  ['freeze-dry', 'Freeze-Dry'],
  ['self-destruct', 'Self-Destruct'],
  ['x-scissor', 'X-Scissor'],
  ['v-create', 'V-create'],
  ['lock-on', 'Lock-On'],
  ['soft-boiled', 'Soft-Boiled'],
  ['mud-slap', 'Mud-Slap'],
  ['wake-up-slap', 'Wake-Up Slap'],
  ['trick-or-treat', 'Trick-or-Treat'],
  ['baby-doll-eyes', 'Baby-Doll Eyes'],
  ['power-up-punch', 'Power-Up Punch'],
  ['multi-attack', 'Multi-Attack'],
  ['topsy-turvy', 'Topsy-Turvy'],
  ['kings-shield', "King's Shield"],
  ['kings-rock', "King's Rock"],
  ['forests-curse', "Forest's Curse"],
  ['lands-wrath', "Land's Wrath"],
  ['natures-madness', "Nature's Madness"],
  ['never-melt-ice', 'Never-Melt Ice'],
  ['heavy-duty-boots', 'Heavy-Duty Boots'],
  ['well-baked-body', 'Well-Baked Body'],
  ['minds-eye', "Mind's Eye"],
  ['dragons-maw', "Dragon's Maw"],
]);

/** Showdown keeps these lowercase inside a name: `Beads of Ruin`, `Light That Burns the Sky`. */
const MINOR_WORDS: ReadonlySet<string> = new Set(['of', 'the', 'and', 'or', 'in']);

const STAT_BY_LABEL: ReadonlyMap<string, StatKey> = new Map(
  STATS.map((stat) => [stat.short.toLowerCase(), stat.key]),
);

/** A Showdown name as a PokéAPI slug: `Mr. Mime` → `mr-mime`, `King's Rock` → `kings-rock`. */
export function toSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’.:,%]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** The PokéAPI form a Showdown species most likely names. */
export function pokeapiFormName(showdownSpecies: string): string {
  const slug = toSlug(showdownSpecies);
  return SHOWDOWN_TO_POKEAPI.get(slug) ?? slug;
}

export function showdownSpeciesName(formName: string, speciesName: string): string {
  const alias = POKEAPI_TO_SHOWDOWN.get(formName);
  if (alias) {
    return alias;
  }
  if (formName === speciesName) {
    return speciesDisplayName(speciesName);
  }
  if (!formName.startsWith(`${speciesName}-`)) {
    return displayName(formName);
  }
  const form = formName
    .slice(speciesName.length + 1)
    .split('-')
    .map(capitalize)
    .join('-');
  return `${speciesDisplayName(speciesName)}-${form}`;
}

export function showdownName(slug: string): string {
  return (
    OTHER_NAMES.get(slug) ??
    slug
      .split('-')
      .map((word, index) => (index > 0 && MINOR_WORDS.has(word) ? word : capitalize(word)))
      .join(' ')
  );
}

/**
 * Reads the text Showdown's "Import/Export" produces. Blank lines separate Pokémon. A backup
 * holding several teams yields only the first.
 */
export function parseShowdownPaste(text: string): ShowdownPaste {
  let teamName: string | null = null;
  let formatShowdownId: string | null = null;
  const sets: ShowdownSet[] = [];
  let block: string[] = [];

  const flush = () => {
    const set = parseSet(block);
    if (set) {
      sets.push(set);
    }
    block = [];
  };

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const header = /^===\s*(?:\[([^\]]*)\]\s*)?(.*?)\s*===$/.exec(line);
    if (header) {
      if (sets.length > 0 || block.length > 0) {
        break;
      }
      formatShowdownId = header[1]?.trim().toLowerCase() || null;
      const name = header[2].split('/').pop()?.trim();
      teamName = name ? name : null;
      continue;
    }
    if (line === '') {
      flush();
    } else {
      block.push(line);
    }
  }
  flush();

  return { teamName, formatShowdownId, sets };
}

export interface ShowdownExportOptions {
  /** Writes a `=== [format] Name ===` header when set, so Showdown files the team under it. */
  readonly formatShowdownId?: string | null;
  readonly teamName?: string;
  /** The level the format battles at; a set at that level gets no `Level:` line. */
  readonly defaultLevel?: number;
}

export function toShowdownPaste(
  members: ReadonlyArray<TeamMember | null>,
  options: ShowdownExportOptions = {},
): string {
  const defaultLevel = options.defaultLevel ?? LEVEL_MAX;
  const sets = members
    .filter((member): member is TeamMember => member !== null)
    .map((member) => toShowdownSet(member, defaultLevel))
    .join('\n\n');
  if (!options.formatShowdownId || !sets) {
    return sets;
  }
  const name = options.teamName?.trim() || 'Untitled';
  return `=== [${options.formatShowdownId}] ${name} ===\n\n${sets}`;
}

function toShowdownSet(member: TeamMember, defaultLevel: number): string {
  const species = showdownSpeciesName(member.name, member.species.name);
  let head =
    member.nickname && member.nickname !== species ? `${member.nickname} (${species})` : species;
  if (member.item) {
    head += ` @ ${showdownName(member.item.name)}`;
  }

  const lines = [head];
  if (member.ability) {
    lines.push(`Ability: ${showdownName(member.ability.name)}`);
  }
  if (member.level !== defaultLevel) {
    lines.push(`Level: ${member.level}`);
  }
  if (member.shiny) {
    lines.push('Shiny: Yes');
  }
  if (member.teraType) {
    lines.push(`Tera Type: ${displayName(member.teraType.name)}`);
  }
  const evs = formatSpread(member.evs, 0);
  if (evs) {
    lines.push(`EVs: ${evs}`);
  }
  if (member.nature) {
    lines.push(`${displayName(member.nature.name)} Nature`);
  }
  const ivs = formatSpread(member.ivs, IV_MAX);
  if (ivs) {
    lines.push(`IVs: ${ivs}`);
  }
  for (const move of member.moves) {
    if (move) {
      lines.push(`- ${showdownName(move.name)}`);
    }
  }
  return lines.join('\n');
}

/** Showdown leaves out stats at their default, and the whole line when all are. */
function formatSpread(spread: StatSpread, omitted: number): string {
  return STATS.filter((stat) => spread[stat.key] !== omitted)
    .map((stat) => `${spread[stat.key]} ${stat.short}`)
    .join(' / ');
}

function parseSet(lines: readonly string[]): ShowdownSet | null {
  const [first, ...rest] = lines;
  if (!first) {
    return null;
  }

  const { species, nickname, item } = parseHeadLine(first);
  if (!species) {
    return null;
  }

  let ability: string | null = null;
  let level: number | null = null;
  let shiny = false;
  let teraType: string | null = null;
  let nature: string | null = null;
  let evs: Partial<StatSpread> = {};
  let ivs: Partial<StatSpread> = {};
  const moves: string[] = [];

  for (const line of rest) {
    if (line.startsWith('-') || line.startsWith('~')) {
      // `Hidden Power [Fire]` names the move and its type; the catalog has only the move.
      const move = line
        .slice(1)
        .replace(/\[.*\]/, '')
        .trim();
      if (move) {
        moves.push(move);
      }
      continue;
    }

    const natureLine = /^(\S+)\s+Nature$/i.exec(line);
    if (natureLine) {
      nature = natureLine[1];
      continue;
    }

    const colon = line.indexOf(':');
    if (colon === -1) {
      continue;
    }
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();

    switch (key) {
      case 'ability':
        ability = value || null;
        break;
      case 'level':
        level = parseLevel(value);
        break;
      case 'shiny':
        shiny = value.toLowerCase() === 'yes';
        break;
      case 'tera type':
        teraType = value || null;
        break;
      case 'evs':
        evs = parseSpread(value, EV_PER_STAT_MAX);
        break;
      case 'ivs':
        ivs = parseSpread(value, IV_MAX);
        break;
    }
  }

  return { species, nickname, item, ability, level, shiny, teraType, nature, evs, ivs, moves };
}

/** `Nickname (Species) (F) @ Item`, where all but the species is optional. */
function parseHeadLine(line: string): Pick<ShowdownSet, 'species' | 'nickname' | 'item'> {
  let rest = line;
  let item: string | null = null;

  const at = rest.lastIndexOf(' @ ');
  if (at !== -1) {
    item = rest.slice(at + 3).trim() || null;
    rest = rest.slice(0, at);
  }

  rest = rest.replace(/\s*\((?:M|F)\)\s*$/, '').trim();

  const named = /^(.*?)\s*\(([^()]+)\)$/.exec(rest);
  if (named && named[1]) {
    return { species: named[2].trim(), nickname: named[1].trim(), item };
  }
  return { species: rest, nickname: null, item };
}

function parseLevel(value: string): number | null {
  const level = Number.parseInt(value, 10);
  return Number.isNaN(level) ? null : clamp(level, LEVEL_MIN, LEVEL_MAX);
}

/** `252 HP / 4 Def / 252 Spe`; stats it doesn't name are left out. */
function parseSpread(value: string, max: number): Partial<StatSpread> {
  const spread: Partial<StatSpread> = {};
  for (const part of value.split('/')) {
    const match = /^(\d+)\s+(\S+)$/.exec(part.trim());
    const key = match ? STAT_BY_LABEL.get(match[2].toLowerCase()) : undefined;
    if (match && key) {
      spread[key] = clamp(Number.parseInt(match[1], 10), 0, max);
    }
  }
  return spread;
}

function speciesDisplayName(speciesName: string): string {
  return SPECIES_NAMES.get(speciesName) ?? displayName(speciesName);
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
