import { RouterOutlet } from '@angular/router';

import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  imports: [RouterOutlet],
  selector: 'app-team-builder-layout',
  styleUrl: './team-builder-layout.css',
  templateUrl: './team-builder-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamBuilderLayout {}
