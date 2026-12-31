import { QUOTES, quoteOn } from '@modules/today/domain/quote';
import { addDays, localDate } from '@shared/domain/local-date';

describe('quoteOn', () => {
  const day = localDate('2026-12-30');

  it('should give another quote each day until all of them were shown', () => {
    const shown = QUOTES.map((_, index) => quoteOn(addDays(day, index)));
    expect(new Set(shown).size).toBe(QUOTES.length);
    expect(quoteOn(addDays(day, QUOTES.length))).toBe(quoteOn(day));
  });

  it('should have a quote for a day before the first one', () => {
    expect(QUOTES).toContain(quoteOn(localDate('2025-11-03')));
  });
});
