import { NameNormalizerPipe } from '@shared/pipes/name-normalizer.pipe';
import { spriteUrl } from '@shared/utils/sprite-url.util';

import { TypeRead } from '@shared/interfaces/pokemon/type/type-read.interface';
import { SpeciesSummary } from '@shared/interfaces/pokemon/pokemon/species-summary.interface';

import { TypeBadge } from '@shared/components/type-badge/type-badge';

import { getTypeColor } from '@shared/utils/get-type-color.util';

import { RouterLink } from '@angular/router';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  imports: [TypeBadge, RouterLink, NameNormalizerPipe],
  selector: 'app-pokemon-card',
  styleUrl: './pokemon-card.css',
  templateUrl: './pokemon-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PokemonCard {
  readonly pokemon = input.required<SpeciesSummary>();

  protected readonly link = computed(() => ['/pokedex/pokemon', this.pokemon().name]);

  protected readonly types = computed<TypeRead[]>(() => {
    const { primaryType, secondaryType } = this.pokemon();
    return secondaryType ? [primaryType, secondaryType] : [primaryType];
  });

  readonly spriteUrl = computed(() => {
    const sprite = this.pokemon().spriteDefault;
    return spriteUrl(sprite) || null;
  });

  protected readonly accent = computed(() =>
    getTypeColor(this.pokemon().primaryType.name.toLocaleLowerCase()),
  );

  protected readonly dex = computed(() =>
    String(this.pokemon().nationalDexNumber).padStart(4, '0'),
  );
}
