import { Pager } from '@shared/components/pager/pager';
import { LoadingSpinner } from '@shared/components/loading-spinner/loading-spinner';

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  signal,
} from '@angular/core';

@Component({
  imports: [Pager, LoadingSpinner],
  selector: 'app-list-shell',
  styleUrl: './list-shell.css',
  templateUrl: './list-shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListShell {
  readonly loading = input<boolean>(false);
  readonly noun = input<string>('results');
  readonly title = input.required<string>();
  readonly total = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly hideSidebar = input<boolean>(false);
  /** Skeletons only fit when the first page is known to be full; otherwise a spinner is honest. */
  readonly placeholder = input<'skeleton' | 'spinner'>('skeleton');
  readonly loadingLabel = input<string | null>(null);

  readonly page = input.required<number>();

  protected readonly sidebarOpen = signal(false);

  protected readonly skeletons = computed<readonly void[]>(() =>
    Array.from({ length: this.pageSize() }),
  );

  /** True once a load has finished, so later loads refresh the shown results in place. */
  protected readonly hasSettled = linkedSignal<boolean, boolean>({
    source: this.loading,
    computation: (loading, previous) =>
      previous !== undefined && (previous.value || (previous.source && !loading)),
  });

  protected readonly spinnerLabel = computed(() => this.loadingLabel() ?? `Loading ${this.noun()}`);

  private readonly waiting = computed(() => this.loading() && this.total() === 0);

  protected readonly showSkeletons = computed(
    () => this.waiting() && !this.hasSettled() && this.placeholder() === 'skeleton',
  );

  protected readonly showSpinner = computed(() => this.waiting() && !this.showSkeletons());

  protected readonly refreshing = computed(() => this.loading() && this.total() > 0);

  protected readonly isEmpty = computed(
    () => !this.loading() && this.hasSettled() && this.total() === 0,
  );

  protected toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }
}
