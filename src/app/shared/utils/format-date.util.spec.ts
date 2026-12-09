import {
  endOfLocalDayIso,
  formatDateTime,
  formatJoinDate,
  formatRelativeDate,
  startOfLocalDayIso,
} from './format-date.util';

/**
 * Dates from the API are shown as friendly labels relative to now, and a missing or unreadable
 * date shows a placeholder instead of "Invalid Date". Day filters cover the whole local day.
 */
describe('format-date util', () => {
  const now = new Date(2024, 5, 15, 12, 0, 0);
  const SECOND = 1000;
  const MINUTE = 60 * SECOND;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  const isoFromNow = (offsetMs: number) => new Date(now.getTime() + offsetMs).toISOString();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('formatRelativeDate', () => {
    it('says just now for anything less than a minute away, in either direction', () => {
      expect(formatRelativeDate(isoFromNow(0))).toBe('just now');
      expect(formatRelativeDate(isoFromNow(-59 * SECOND))).toBe('just now');
      expect(formatRelativeDate(isoFromNow(30 * SECOND))).toBe('just now');
    });

    it('counts minutes once a full minute has passed', () => {
      expect(formatRelativeDate(isoFromNow(-MINUTE))).toBe('1 minute ago');
      expect(formatRelativeDate(isoFromNow(-5 * MINUTE))).toBe('5 minutes ago');
    });

    it('counts hours once a full hour has passed', () => {
      expect(formatRelativeDate(isoFromNow(-3 * HOUR))).toBe('3 hours ago');
    });

    it('uses natural words for a single day, week, month or year', () => {
      expect(formatRelativeDate(isoFromNow(-DAY))).toBe('yesterday');
      expect(formatRelativeDate(isoFromNow(DAY))).toBe('tomorrow');
      expect(formatRelativeDate(isoFromNow(-7 * DAY))).toBe('last week');
      expect(formatRelativeDate(isoFromNow(-31 * DAY))).toBe('last month');
      expect(formatRelativeDate(isoFromNow(-366 * DAY))).toBe('last year');
    });

    it('counts several days, weeks, months or years', () => {
      expect(formatRelativeDate(isoFromNow(-3 * DAY))).toBe('3 days ago');
      expect(formatRelativeDate(isoFromNow(-14 * DAY))).toBe('2 weeks ago');
      expect(formatRelativeDate(isoFromNow(-92 * DAY))).toBe('3 months ago');
      expect(formatRelativeDate(isoFromNow(-3 * 366 * DAY))).toBe('3 years ago');
    });

    it('describes future dates as upcoming', () => {
      expect(formatRelativeDate(isoFromNow(2 * HOUR))).toBe('in 2 hours');
      expect(formatRelativeDate(isoFromNow(3 * DAY))).toBe('in 3 days');
    });

    it('follows the clock as time passes', () => {
      const iso = isoFromNow(0);
      expect(formatRelativeDate(iso)).toBe('just now');

      vi.setSystemTime(now.getTime() + 2 * HOUR);

      expect(formatRelativeDate(iso)).toBe('2 hours ago');
    });

    it('shows a placeholder for a missing or unreadable date', () => {
      expect(formatRelativeDate(undefined)).toBe('—');
      expect(formatRelativeDate('')).toBe('—');
      expect(formatRelativeDate('not a date')).toBe('—');
    });
  });

  describe('formatJoinDate', () => {
    const joined = new Date(2024, 2, 5, 10, 30).toISOString();

    it('writes the day, the full month name and the year by default', () => {
      expect(formatJoinDate(joined)).toBe('5 March 2024');
    });

    it('abbreviates the month in the short style', () => {
      expect(formatJoinDate(joined, 'short')).toBe('5 Mar 2024');
    });

    it('shows a placeholder for a missing or unreadable date', () => {
      expect(formatJoinDate(undefined)).toBe('—');
      expect(formatJoinDate('not a date', 'short')).toBe('—');
    });
  });

  describe('formatDateTime', () => {
    it('shows the local date and the local time', () => {
      const label = formatDateTime(new Date(2024, 2, 5, 14, 7).toISOString());

      expect(label).toContain('5 Mar 2024');
      expect(label).toContain('14:07');
    });

    it('shows a placeholder for a missing or unreadable date', () => {
      expect(formatDateTime(null)).toBe('—');
      expect(formatDateTime(undefined)).toBe('—');
      expect(formatDateTime('not a date')).toBe('—');
    });
  });

  describe('local day bounds', () => {
    it('starts the day at local midnight', () => {
      expect(startOfLocalDayIso('2024-03-05')).toBe(new Date(2024, 2, 5, 0, 0, 0, 0).toISOString());
    });

    it('ends the day at the last local millisecond', () => {
      expect(endOfLocalDayIso('2024-03-05')).toBe(
        new Date(2024, 2, 5, 23, 59, 59, 999).toISOString(),
      );
    });

    it('gives no bound for an empty or unreadable day', () => {
      expect(startOfLocalDayIso('')).toBeUndefined();
      expect(endOfLocalDayIso('')).toBeUndefined();
      expect(startOfLocalDayIso('garbage')).toBeUndefined();
      expect(endOfLocalDayIso('2024-03')).toBeUndefined();
    });
  });
});
