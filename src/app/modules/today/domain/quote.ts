import { daysBetween, LocalDate, localDate } from '@shared/domain/local-date';

export interface Quote {
  readonly text: string;
  readonly source: string;
}

const FIRST_DAY = localDate('2026-01-01');

/** Copied word for word from editions in the public domain. */
export const QUOTES: readonly [Quote, ...Quote[]] = [
  {
    text: 'The journey of a thousand li commenced with a single step.',
    source: 'Laozi, Tao Te Ching',
  },
  {
    text: 'Never suffer an exception to occur till the new habit is securely rooted in your life.',
    source: 'William James, The Principles of Psychology',
  },
  {
    text: 'To affect the quality of the day, that is the highest of arts.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'That which is an obstacle on the road helps us on this road.',
    source: 'Marcus Aurelius, Meditations',
  },
  {
    text: 'Resolve to perform what you ought; perform without fail what you resolve.',
    source: 'Benjamin Franklin, Autobiography',
  },
  {
    text: 'He who overcomes others is strong; he who overcomes himself is mighty.',
    source: 'Laozi, Tao Te Ching',
  },
  {
    text: 'Nothing great was ever achieved without enthusiasm.',
    source: 'Ralph Waldo Emerson, Circles',
  },
  {
    text: 'Though but one basketful is thrown at a time, the advancing with it is my own going forward.',
    source: 'Confucius, Analects',
  },
  {
    text: 'If you once gain time and respite, you will more easily command yourself.',
    source: 'Epictetus, Enchiridion',
  },
  {
    text: 'Keep the faculty of effort alive in you by a little gratuitous exercise every day.',
    source: 'William James, The Principles of Psychology',
  },
  {
    text: 'No longer talk at all about the kind of man that a good man ought to be, but be such.',
    source: 'Marcus Aurelius, Meditations',
  },
  {
    text: 'If you have built castles in the air, your work need not be lost; that is where they should be. Now put the foundations under them.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'The tree which fills the arms grew from the tiniest sprout.',
    source: 'Laozi, Tao Te Ching',
  },
  {
    text: 'Lose no time; be always employ’d in something useful; cut off all unnecessary actions.',
    source: 'Benjamin Franklin, Autobiography',
  },
  {
    text: 'When you have faults, do not fear to abandon them.',
    source: 'Confucius, Analects',
  },
  {
    text: 'I am rising to the work of a human being.',
    source: 'Marcus Aurelius, Meditations',
  },
  {
    text: 'A single slip undoes more than a great many turns will wind again.',
    source: 'William James, The Principles of Psychology',
  },
  {
    text: 'I know of no more encouraging fact than the unquestionable ability of man to elevate his life by a conscious endeavor.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'Trust thyself: every heart vibrates to that iron string.',
    source: 'Ralph Waldo Emerson, Self-Reliance',
  },
  {
    text: 'Action should be taken before a thing has made its appearance; order should be secured before disorder has begun.',
    source: 'Laozi, Tao Te Ching',
  },
  {
    text: 'Learning without thought is labour lost; thought without learning is perilous.',
    source: 'Confucius, Analects',
  },
  {
    text: 'The soul is dyed by the thoughts.',
    source: 'Marcus Aurelius, Meditations',
  },
  {
    text: 'Our life is frittered away by detail.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'They who know the truth are not equal to those who love it, and they who love it are not equal to those who delight in it.',
    source: 'Confucius, Analects',
  },
  {
    text: 'Let him step to the music which he hears, however measured or far away.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'Do not act as if thou wert going to live ten thousand years.',
    source: 'Marcus Aurelius, Meditations',
  },
  {
    text: 'He will meet with a success unexpected in common hours.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'Only that day dawns to which we are awake.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'Things do not change; we change.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'As if you could kill time without injuring eternity.',
    source: 'Henry David Thoreau, Walden',
  },
  {
    text: 'To see what is right and not to do it is want of courage.',
    source: 'Confucius, Analects',
  },
  {
    text: 'Let whatever appears to be the best be to you an inviolable law.',
    source: 'Epictetus, Enchiridion',
  },
  {
    text: 'We must make automatic and habitual, as early as possible, as many useful actions as we can.',
    source: 'William James, The Principles of Psychology',
  },
  {
    text: 'Seize the very first possible opportunity to act on every resolution you make.',
    source: 'William James, The Principles of Psychology',
  },
  {
    text: 'Look within. Within is the fountain of good, and it will ever bubble up, if thou wilt ever dig.',
    source: 'Marcus Aurelius, Meditations',
  },
  {
    text: 'Human felicity is produc’d not so much by great pieces of good fortune that seldom happen, as by little advantages that occur every day.',
    source: 'Benjamin Franklin, Autobiography',
  },
];

/** The same one all day, and the next one tomorrow. */
export function quoteOn(day: LocalDate): Quote {
  return QUOTES[Math.abs(daysBetween(FIRST_DAY, day)) % QUOTES.length] ?? QUOTES[0];
}
