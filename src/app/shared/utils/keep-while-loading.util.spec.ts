import { signal } from '@angular/core';

import { keepWhileLoading } from './keep-while-loading.util';

/** While a new page loads, the list must keep showing the previous one instead of going blank. */
describe('keepWhileLoading', () => {
  function fakeResource(initial: string[]) {
    const isLoading = signal(false);
    const value = signal(initial);
    return { isLoading, value };
  }

  it('passes the value through when nothing is loading', () => {
    const resource = fakeResource(['bulbasaur']);
    const kept = keepWhileLoading(resource);

    expect(kept()).toEqual(['bulbasaur']);
  });

  it('keeps the last value while the next one loads', () => {
    const resource = fakeResource(['bulbasaur']);
    const kept = keepWhileLoading(resource);
    kept();

    resource.isLoading.set(true);
    resource.value.set([]);

    expect(kept()).toEqual(['bulbasaur']);
  });

  it('switches to the new value once loading ends', () => {
    const resource = fakeResource(['bulbasaur']);
    const kept = keepWhileLoading(resource);
    kept();

    resource.isLoading.set(true);
    resource.value.set([]);
    kept();
    resource.value.set(['charmander']);
    resource.isLoading.set(false);

    expect(kept()).toEqual(['charmander']);
  });

  it('shows the default value on the very first load', () => {
    const resource = fakeResource([]);
    resource.isLoading.set(true);

    expect(keepWhileLoading(resource)()).toEqual([]);
  });
});
