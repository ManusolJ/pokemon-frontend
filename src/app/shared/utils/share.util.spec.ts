import { TEAMS_SHARE_PATH } from '@shared/constants/teams.constants';

import { copyToClipboard, shareLinkUrl } from './share.util';

/** Shared team links point at this site, and copying reports honestly whether it worked. */
describe('share.util', () => {
  describe('shareLinkUrl', () => {
    it('builds an absolute link to the shared team page on this site', () => {
      expect(shareLinkUrl('abc123')).toBe(`${window.location.origin}${TEAMS_SHARE_PATH}/abc123`);
    });
  });

  describe('copyToClipboard', () => {
    const stubClipboard = (clipboard: Pick<Clipboard, 'writeText'> | undefined) => {
      Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
    };

    afterEach(() => {
      Reflect.deleteProperty(navigator, 'clipboard');
    });

    it('writes the text and reports success', async () => {
      const writeText = vi.fn(() => Promise.resolve());
      stubClipboard({ writeText });

      await expect(copyToClipboard('https://example.test/teams/s/x')).resolves.toBe(true);
      expect(writeText).toHaveBeenCalledWith('https://example.test/teams/s/x');
    });

    it('reports failure when the browser refuses the write', async () => {
      stubClipboard({ writeText: () => Promise.reject(new DOMException('denied')) });

      await expect(copyToClipboard('text')).resolves.toBe(false);
    });

    it('reports failure when there is no clipboard API', async () => {
      stubClipboard(undefined);

      await expect(copyToClipboard('text')).resolves.toBe(false);
    });
  });
});
