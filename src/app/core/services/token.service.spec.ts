import { JwtPayload } from '@shared/interfaces/auth/jwt-payload.interface';

import { TokenService } from './token.service';

import { TestBed } from '@angular/core/testing';

/**
 * localStorage is the single source of truth for the session, shared by every tab. The service
 * has to mirror it faithfully (including writes made by other tabs) and must report a token as
 * about to expire early enough for it to be renewed before the API starts rejecting it.
 */
describe('TokenService', () => {
  const NOW = new Date('2026-01-01T00:00:00Z').getTime();

  const base64Url = (value: unknown): string =>
    btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const jwt = (payload: Partial<JwtPayload>): string => {
    const claims: JwtPayload = {
      sub: '42',
      iat: NOW / 1_000,
      exp: NOW / 1_000 + 900,
      authorities: [],
      type: 'access',
      ...payload,
    };
    return `${base64Url({ alg: 'none', typ: 'JWT' })}.${base64Url(claims)}.signature`;
  };

  const service = () => TestBed.inject(TokenService);

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  describe('storing and clearing tokens', () => {
    it('starts signed out when nothing is stored', () => {
      expect(service().isAuthenticated()).toBe(false);
      expect(service().getAccessToken()).toBeNull();
      expect(service().hasRefreshToken()).toBe(false);
    });

    it('starts signed in when a token is already stored', () => {
      localStorage.setItem('accessToken', 'stored-access');

      expect(service().isAuthenticated()).toBe(true);
      expect(service().getAccessToken()).toBe('stored-access');
    });

    it('writes both tokens and their expiry to storage and signs the user in', () => {
      const tokens = service();

      tokens.setTokens({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 900_000 });

      expect(localStorage.getItem('accessToken')).toBe('access');
      expect(localStorage.getItem('refreshToken')).toBe('refresh');
      expect(localStorage.getItem('tokenExpiresAt')).toBe(String(NOW + 900_000));
      expect(tokens.isAuthenticated()).toBe(true);
      expect(tokens.getAccessToken()).toBe('access');
      expect(tokens.getRefreshToken()).toBe('refresh');
      expect(tokens.hasRefreshToken()).toBe(true);
    });

    it('removes every stored key and signs the user out', () => {
      const tokens = service();
      tokens.setTokens({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 900_000 });

      tokens.clearTokens();

      expect(localStorage.getItem('accessToken')).toBeNull();
      expect(localStorage.getItem('refreshToken')).toBeNull();
      expect(localStorage.getItem('tokenExpiresAt')).toBeNull();
      expect(tokens.isAuthenticated()).toBe(false);
      expect(tokens.getAccessToken()).toBeNull();
      expect(tokens.hasRefreshToken()).toBe(false);
    });
  });

  describe('willExpireSoon', () => {
    it('is true exactly when the default 30 second buffer reaches the expiry', () => {
      const tokens = service();

      tokens.setTokens({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 30_001 });
      expect(tokens.willExpireSoon()).toBe(false);

      vi.setSystemTime(NOW + 1);
      expect(tokens.willExpireSoon()).toBe(true);
    });

    it('treats a token that has already expired as expiring soon', () => {
      const tokens = service();
      tokens.setTokens({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 60_000 });

      vi.setSystemTime(NOW + 120_000);

      expect(tokens.willExpireSoon()).toBe(true);
    });

    it('honours a custom buffer', () => {
      const tokens = service();
      tokens.setTokens({ accessToken: 'access', refreshToken: 'refresh', expiresIn: 60_000 });

      expect(tokens.willExpireSoon()).toBe(false);
      expect(tokens.willExpireSoon(59_999)).toBe(false);
      expect(tokens.willExpireSoon(60_000)).toBe(true);
    });

    it('is false when there is no token and no stored expiry', () => {
      expect(service().willExpireSoon()).toBe(false);
    });

    it('falls back to the exp claim when no expiry is stored', () => {
      localStorage.setItem('accessToken', jwt({ exp: (NOW + 30_000) / 1_000 }));
      const tokens = service();

      expect(tokens.willExpireSoon()).toBe(true);
      expect(tokens.willExpireSoon(29_000)).toBe(false);
    });

    it('falls back to the exp claim when the stored expiry is not a number', () => {
      localStorage.setItem('accessToken', jwt({ exp: (NOW + 10_000) / 1_000 }));
      localStorage.setItem('tokenExpiresAt', 'not-a-number');

      expect(service().willExpireSoon()).toBe(true);
    });

    it('prefers the stored expiry over the exp claim', () => {
      localStorage.setItem('accessToken', jwt({ exp: (NOW + 10_000) / 1_000 }));
      localStorage.setItem('tokenExpiresAt', String(NOW + 900_000));

      expect(service().willExpireSoon()).toBe(false);
    });
  });

  describe('reading the token', () => {
    it('reads the username from the token', () => {
      localStorage.setItem('accessToken', jwt({ username: 'ash' }));

      expect(service().username()).toBe('ash');
    });

    it('has no username when the token does not carry one, or when signed out', () => {
      localStorage.setItem('accessToken', jwt({}));
      expect(service().username()).toBeNull();

      service().clearTokens();
      expect(service().username()).toBeNull();
    });

    it('grants no role, rather than failing, when the token has no authorities claim', () => {
      localStorage.setItem('accessToken', jwt({ authorities: undefined }));

      expect(service().hasRole('ROLE_ADMIN')).toBe(false);
    });

    it('grants a role only when the token lists that authority', () => {
      localStorage.setItem('accessToken', jwt({ authorities: ['ROLE_USER', 'ROLE_ADMIN'] }));
      const tokens = service();

      expect(tokens.hasRole('ROLE_ADMIN')).toBe(true);
      expect(tokens.hasRole('ROLE_MODERATOR')).toBe(false);
    });

    it('grants no role when signed out', () => {
      expect(service().hasRole('ROLE_USER')).toBe(false);
    });

    it('treats an undecodable token as carrying no claims instead of throwing', () => {
      localStorage.setItem('accessToken', 'not-a-jwt');
      const tokens = service();

      expect(tokens.isAuthenticated()).toBe(true);
      expect(tokens.username()).toBeNull();
      expect(tokens.hasRole('ROLE_USER')).toBe(false);
      expect(tokens.willExpireSoon()).toBe(false);
    });
  });

  describe('other tabs', () => {
    const storageEvent = (key: string | null) =>
      window.dispatchEvent(new StorageEvent('storage', { key }));

    it('reloadAccessToken picks up a token another tab wrote', () => {
      localStorage.setItem('accessToken', 'old-access');
      const tokens = service();

      localStorage.setItem('accessToken', 'new-access');

      expect(tokens.getAccessToken()).toBe('old-access');
      expect(tokens.reloadAccessToken()).toBe('new-access');
      expect(tokens.getAccessToken()).toBe('new-access');
    });

    it('reloadAccessToken notices that another tab signed out', () => {
      localStorage.setItem('accessToken', 'old-access');
      const tokens = service();

      localStorage.removeItem('accessToken');

      expect(tokens.reloadAccessToken()).toBeNull();
      expect(tokens.isAuthenticated()).toBe(false);
    });

    it('follows a storage event for the access token', () => {
      localStorage.setItem('accessToken', 'old-access');
      const tokens = service();

      localStorage.setItem('accessToken', 'new-access');
      storageEvent('accessToken');

      expect(tokens.getAccessToken()).toBe('new-access');
    });

    it('follows a storage event for a cleared storage', () => {
      localStorage.setItem('accessToken', 'old-access');
      const tokens = service();

      localStorage.clear();
      storageEvent(null);

      expect(tokens.isAuthenticated()).toBe(false);
    });

    it('ignores storage events for unrelated keys', () => {
      localStorage.setItem('accessToken', 'old-access');
      const tokens = service();

      localStorage.setItem('accessToken', 'new-access');
      storageEvent('theme');

      expect(tokens.getAccessToken()).toBe('old-access');
    });
  });
});
