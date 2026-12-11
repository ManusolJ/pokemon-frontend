import { renderMarkdown } from '@shared/utils/markdown.util';

import {
  input,
  computed,
  Component,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';

/** Renders user-written Markdown as prose. */
@Component({
  selector: 'app-markdown',
  styleUrl: './markdown.css',
  template: '<div class="markdown" [innerHTML]="html()"></div>',
  // The rendered HTML is added at runtime, so scoped styles would never reach it.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Markdown {
  readonly text = input.required<string>();

  protected readonly html = computed(() => renderMarkdown(this.text()));
}
