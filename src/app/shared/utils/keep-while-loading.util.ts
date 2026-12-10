import { linkedSignal, Resource, Signal } from '@angular/core';

/**
 * A resource falls back to its default value as soon as its params change. This keeps the
 * last loaded value instead, so a list stays on screen until the next page arrives.
 */
export function keepWhileLoading<T>(resource: Pick<Resource<T>, 'isLoading' | 'value'>): Signal<T> {
  return linkedSignal<{ loading: boolean; value: T }, T>({
    source: () => ({ loading: resource.isLoading(), value: resource.value() }),
    computation: (next, previous) => (next.loading && previous ? previous.value : next.value),
  });
}
