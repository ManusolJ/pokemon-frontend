import { safeRedirect } from './redirect.util';

/**
 * After signing in, the user is only ever sent to a page of this site: anything that could
 * point at another host is replaced by the home page.
 */
describe('safeRedirect', () => {
  it('keeps a relative path on this site, with its query and fragment', () => {
    expect(safeRedirect('/profile')).toBe('/profile');
    expect(safeRedirect('/teams/42?tab=moves#slot-3')).toBe('/teams/42?tab=moves#slot-3');
    expect(safeRedirect('/')).toBe('/');
  });

  it('goes home when there is no target', () => {
    expect(safeRedirect(null)).toBe('/');
    expect(safeRedirect(undefined)).toBe('/');
    expect(safeRedirect('')).toBe('/');
  });

  it('refuses absolute URLs', () => {
    expect(safeRedirect('https://evil.example')).toBe('/');
    expect(safeRedirect('http://evil.example/profile')).toBe('/');
    expect(safeRedirect('javascript:alert(1)')).toBe('/');
  });

  it('refuses protocol-relative URLs that point at another host', () => {
    expect(safeRedirect('//evil.example')).toBe('/');
    expect(safeRedirect('//evil.example/profile')).toBe('/');
  });

  it('refuses paths that do not start at the site root', () => {
    expect(safeRedirect('profile')).toBe('/');
    expect(safeRedirect('../profile')).toBe('/');
    expect(safeRedirect(' /profile')).toBe('/');
  });

  it('refuses paths a browser would read as another host: backslashes and control characters', () => {
    expect(safeRedirect('/\\evil.example')).toBe('/');
    expect(safeRedirect('/\t/evil.example')).toBe('/');
    expect(safeRedirect('/profile\n')).toBe('/');
  });
});
