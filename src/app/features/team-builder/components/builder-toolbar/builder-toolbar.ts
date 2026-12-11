import { NavItem } from '@shared/interfaces/ui/generic/nav-item.interface';

import { RouterLink, RouterLinkActive } from '@angular/router';

import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-builder-toolbar',
  styleUrl: './builder-toolbar.css',
  templateUrl: './builder-toolbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuilderToolbar {
  protected readonly tabs: readonly NavItem[] = [
    { label: 'Builder', path: '/team-builder/builder' },
    { label: 'Analysis', path: '/team-builder/analysis' },
    { label: 'Strategy', path: '/team-builder/strategy' },
  ];
}
