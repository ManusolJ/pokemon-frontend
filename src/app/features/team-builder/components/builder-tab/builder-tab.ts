import { TEAMS_MY_PATH } from '@shared/constants/teams.constants';

import { MAX_TEAM_NAME_LENGTH } from '@shared/constants/teams.constants';

import { ItemRead } from '@shared/interfaces/pokemon/item/item-read.interface';
import { MoveRead } from '@shared/interfaces/pokemon/move/move-read.interface';
import { NatureRead } from '@shared/interfaces/pokemon/nature/nature-read.interface';
import { ItemSummary } from '@shared/interfaces/pokemon/item/item-summary.interface';
import { PokemonRead } from '@shared/interfaces/pokemon/pokemon/pokemon-read.interface';
import { AbilityRead } from '@shared/interfaces/pokemon/ability/ability-read.interface';
import { AbilitySummary } from '@shared/interfaces/pokemon/ability/ability-summary.interface';
import { Game } from '@shared/interfaces/pokemon/format/game.interface';

import { AuthService } from '@core/services/auth.service';
import { TypeService } from '@core/services/type.service';
import { TypeEffectivenessService } from '@core/services/type-effectiveness.service';
import { TeamBuilderSaveService } from '@core/services/team-builder-save.service';
import { TeamBuilderStateService } from '@core/services/team-builder-state.service';
import { TeamRulesService } from '@core/services/team-rules.service';

import { Modal } from '@shared/components/modal/modal';

import { TeamGrid } from '@features/team-builder/components/team-grid/team-grid';
import { RoleSpread } from '@features/team-builder/components/role-spread/role-spread';
import { TeamCoverage } from '@features/team-builder/components/team-coverage/team-coverage';
import { MatchupLedger } from '@features/team-builder/components/matchup-ledger/matchup-ledger';
import { BuilderToolbar } from '@features/team-builder/components/builder-toolbar/builder-toolbar';
import { FormatPicker } from '@features/team-builder/components/format-picker/format-picker';
import { StatSpread } from '@features/team-builder/components/stat-spread/stat-spread';
import { SelectedPokemon } from '@features/team-builder/components/selected-pokemon/selected-pokemon';

import { MovePicker } from '@features/team-builder/modals/move-picker/move-picker';
import { ItemPicker } from '@features/team-builder/modals/item-picker/item-picker';
import { NaturePicker } from '@features/team-builder/modals/nature-picker/nature-picker';
import { AbilityPicker } from '@features/team-builder/modals/ability-picker/ability-picker';
import { PokemonPicker } from '@features/team-builder/modals/pokemon-picker/pokemon-picker';
import { ShowdownExportModal } from '@features/team-builder/modals/showdown-export/showdown-export';
import { ShowdownImportModal } from '@features/team-builder/modals/showdown-import/showdown-import';

import { newTeamMember } from '@shared/utils/team-member.util';
import { convertMember, describeGameChange, startingLevel } from '@shared/utils/game-rules.util';

import { rxResource } from '@angular/core/rxjs-interop';

import {
  inject,
  signal,
  computed,
  Component,
  DestroyRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [
    Modal,
    FormatPicker,
    RoleSpread,
    BuilderToolbar,
    TeamGrid,
    TeamCoverage,
    MatchupLedger,
    SelectedPokemon,
    StatSpread,
    PokemonPicker,
    MovePicker,
    ItemPicker,
    NaturePicker,
    AbilityPicker,
    ShowdownImportModal,
    ShowdownExportModal,
    RouterLink,
  ],
  selector: 'app-builder-tab',
  styleUrl: './builder-tab.css',
  templateUrl: './builder-tab.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuilderTab {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly typeService = inject(TypeService);
  private readonly typeEffectivenessService = inject(TypeEffectivenessService);
  private readonly saver = inject(TeamBuilderSaveService);
  protected readonly state = inject(TeamBuilderStateService);
  private readonly teamRules = inject(TeamRulesService);

  /** A format change waiting for the user to confirm what it does to the team. */
  protected readonly pendingFormat = signal<{
    readonly id: number | null;
    readonly name: string;
    readonly from: Game;
    readonly to: Game;
    readonly changes: readonly string[];
  } | null>(null);

  protected readonly movePickerSlot = signal<number | null>(null);
  protected readonly pokemonPickerSlot = signal<number | null>(null);
  protected readonly itemPickerOpen = signal(false);
  protected readonly naturePickerOpen = signal(false);
  protected readonly abilityPickerOpen = signal(false);
  protected readonly importOpen = signal(false);
  protected readonly exportOpen = signal(false);

  protected readonly maxTeamNameLength = MAX_TEAM_NAME_LENGTH;

  protected readonly saving = this.saver.saving;
  protected readonly saveError = this.saver.error;
  protected readonly saveConflict = this.saver.conflict;
  protected readonly savedTeamId = this.saver.savedTeamId;

  protected readonly teamsMyPath = TEAMS_MY_PATH;

  private readonly typesResource = rxResource({
    stream: () => this.typeService.getAllTypes(),
    defaultValue: [],
  });

  protected readonly types = computed(() => this.typesResource.value());

  private readonly chartResource = rxResource({
    stream: () => this.typeEffectivenessService.loadChart(),
  });

  protected readonly chart = computed(() =>
    this.chartResource.hasValue() ? this.chartResource.value().chart : null,
  );
  protected readonly chartTypes = computed(() =>
    this.chartResource.hasValue() ? this.chartResource.value().types : [],
  );
  protected readonly chartError = computed(() => !!this.chartResource.error());

  protected readonly optionsError = computed(() => !!this.typesResource.error());

  protected readonly isAuthenticated = this.authService.isAuthenticated;

  protected readonly abilities = computed(
    () => this.state.activeMember()?.availableAbilities ?? [],
  );

  protected readonly currentMove = computed<MoveRead | null>(() => {
    const slot = this.movePickerSlot();
    const member = this.state.activeMember();
    if (slot === null || !member) {
      return null;
    }
    return member.moves[slot] ?? null;
  });

  protected readonly disabledMoveIds = computed<readonly number[]>(() => {
    const slot = this.movePickerSlot();
    const member = this.state.activeMember();
    if (slot === null || !member) {
      return [];
    }
    return member.moves
      .map((move, index) => (index === slot ? null : (move?.id ?? null)))
      .filter((id): id is number => id !== null);
  });

  protected readonly currentItemId = computed(() => this.state.activeMember()?.item?.id ?? null);
  protected readonly currentNatureId = computed(
    () => this.state.activeMember()?.nature?.id ?? null,
  );
  protected readonly currentAbilityId = computed(
    () => this.state.activeMember()?.ability?.id ?? null,
  );

  protected readonly saveBlocker = this.saver.blocker;

  protected readonly hasMembers = computed(() => this.state.members().some((m) => m !== null));

  protected readonly canSave = this.saver.canSave;

  constructor() {
    // A save still running keeps its result for when the user comes back to the builder.
    this.destroyRef.onDestroy(() => this.saver.clearOutcome());
  }

  protected onSlotAdd(teamSlot: number): void {
    this.pokemonPickerSlot.set(teamSlot);
  }

  protected onPokemonPicked(pokemon: PokemonRead): void {
    const slot = this.pokemonPickerSlot();
    if (slot === null) {
      return;
    }

    this.state.addMember(slot, newTeamMember(pokemon, startingLevel(this.teamRules.rules())));
    this.pokemonPickerSlot.set(null);
  }

  protected onPokemonPickerClosed(): void {
    this.pokemonPickerSlot.set(null);
  }

  protected onOpenMovePicker(slot: number): void {
    this.movePickerSlot.set(slot);
  }

  protected onMovePicked(move: MoveRead | null): void {
    const slot = this.movePickerSlot();
    const member = this.state.activeMember();
    if (slot === null || !member) {
      return;
    }
    const moves = [...member.moves];
    moves[slot] = move;
    this.state.updateActiveMember({ ...member, moves });
    this.movePickerSlot.set(null);
  }

  protected onMovePickerClosed(): void {
    this.movePickerSlot.set(null);
  }

  protected onOpenItemPicker(): void {
    if (this.state.activeMember()) {
      this.itemPickerOpen.set(true);
    }
  }

  protected onItemPicked(item: ItemRead | null): void {
    const member = this.state.activeMember();
    if (!member) {
      return;
    }
    const next: ItemSummary | null = item
      ? { id: item.id, name: item.name, spriteUrl: item.spriteUrl }
      : null;
    this.state.updateActiveMember({ ...member, item: next });
    this.itemPickerOpen.set(false);
  }

  protected onItemPickerClosed(): void {
    this.itemPickerOpen.set(false);
  }

  protected onOpenNaturePicker(): void {
    if (this.state.activeMember()) {
      this.naturePickerOpen.set(true);
    }
  }

  protected onNaturePicked(nature: NatureRead | null): void {
    const member = this.state.activeMember();
    if (!member) {
      return;
    }
    this.state.updateActiveMember({ ...member, nature });
    this.naturePickerOpen.set(false);
  }

  protected onNaturePickerClosed(): void {
    this.naturePickerOpen.set(false);
  }

  protected onOpenAbilityPicker(): void {
    if (this.state.activeMember()) {
      this.abilityPickerOpen.set(true);
    }
  }

  protected onAbilityPicked(ability: AbilityRead | null): void {
    const member = this.state.activeMember();
    if (!member) {
      return;
    }
    const next: AbilitySummary | null = ability ? { id: ability.id, name: ability.name } : null;
    this.state.updateActiveMember({ ...member, ability: next });
    this.abilityPickerOpen.set(false);
  }

  protected onAbilityPickerClosed(): void {
    this.abilityPickerOpen.set(false);
  }

  protected onImported(): void {
    this.saver.clearOutcome();
  }

  /** Switching to a format of another game first shows what it changes. */
  protected onFormatChange(formatId: number | null): void {
    const from = this.teamRules.game() ?? 'SV';
    const target = this.teamRules.formatById(formatId);
    const to = target?.game ?? 'SV';
    const changes = describeGameChange(this.state.members(), from, to);
    if (changes.length === 0) {
      this.state.applyFormat(formatId, (member) => convertMember(member, from, to));
      return;
    }
    this.pendingFormat.set({ id: formatId, name: target?.name ?? 'Free build', from, to, changes });
  }

  protected confirmFormat(): void {
    const pending = this.pendingFormat();
    if (!pending) {
      return;
    }
    this.state.applyFormat(pending.id, (member) => convertMember(member, pending.from, pending.to));
    this.pendingFormat.set(null);
  }

  protected resetAll(): void {
    this.state.reset();
    this.saver.clearOutcome();
  }

  protected setPrivate(isPrivate: boolean): void {
    this.state.setPrivate(isPrivate);
  }

  protected save(): void {
    this.saver.saveDraft();
  }

  /** Keeps a conflicting draft by saving it as a new team instead of over the changed one. */
  protected saveAsNewTeam(): void {
    this.state.detachFromSource();
    this.save();
  }
}
