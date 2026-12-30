import { localDate } from '../dates/local-date';
import { parseQuickAdd, QuickAddTarget } from './quick-add';

// A Wednesday.
const TODAY = localDate('2026-12-30');
const read = (text: string, target?: QuickAddTarget) => parseQuickAdd(text, TODAY, target);

describe('parseQuickAdd', () => {
  it.each([
    ['Dentist Friday 5pm', { title: 'Dentist', date: '2027-01-01', start: 1020 }],
    ['lunch with Ana 1:30 pm', { title: 'Lunch with Ana', date: '2026-12-30', start: 810 }],
    ['Call at 17:30 tomorrow', { title: 'Call', date: '2026-12-31', start: 1050 }],
    ['Midnight snack 12am', { title: 'Midnight snack', start: 0 }],
    ['Film Friday 8pm for 2 hours', { title: 'Film', start: 1200, minutes: 120 }],
    ['Party 31 Dec 11pm for 3 hours', { title: 'Party', date: '2026-12-31', minutes: 60 }],
    ['Stretch every day 7am', { title: 'Stretch', date: '2026-12-30', repeat: 'daily' }],
  ])('should make an event from "%s"', (text, expected) => {
    expect(read(text)).toEqual([{ kind: 'event', draft: expect.objectContaining(expected) }]);
  });

  it('should make one weekly event for each named day', () => {
    expect(read('Swim every Tue and Fri 6:30am')).toEqual([
      {
        kind: 'event',
        draft: { title: 'Swim', date: '2027-01-01', start: 390, minutes: 60, repeat: 'weekly' },
      },
      {
        kind: 'event',
        draft: { title: 'Swim', date: '2027-01-05', start: 390, minutes: 60, repeat: 'weekly' },
      },
    ]);
  });

  it.each([
    ['Buy lamps', { title: 'Buy lamps', due: null, project: '', important: false }],
    [
      'Send the draft Monday #New-site !',
      { title: 'Send the draft', due: '2027-01-04', project: 'New site', important: true },
    ],
    ['Pay rent by 1 January', { title: 'Pay rent', due: '2027-01-01' }],
    ['Renew pass June 20', { title: 'Renew pass', due: '2027-06-20' }],
    ['Plan trip next Friday', { title: 'Plan trip', due: '2027-01-08' }],
    ['Order paint Wednesday', { title: 'Order paint', due: '2026-12-30' }],
    ['Post letter sat', { title: 'Post letter', due: '2027-01-02' }],
  ])('should make a task from "%s"', (text, expected) => {
    expect(read(text)).toEqual([{ kind: 'task', draft: expect.objectContaining(expected) }]);
  });

  it.each(['Buy sun cream', 'Find the mon amour poster', 'Watch 300', 'Tidy up for 2 hours'])(
    'should leave the words of "%s" alone',
    (text) => {
      expect(read(text)).toEqual([
        { kind: 'task', draft: { title: text, due: null, project: '', important: false } },
      ]);
    },
  );

  it('should ignore a date that does not exist', () => {
    expect(read('Report 31 June')[0]?.draft).toMatchObject({ title: 'Report', due: null });
  });

  it('should wait for the next leap day', () => {
    expect(read('Leap party 29 Feb')[0]?.draft).toMatchObject({ due: '2028-02-29' });
  });

  it('should follow the page it is used on', () => {
    expect(read('Museum Friday', 'event')).toEqual([
      { kind: 'event', draft: expect.objectContaining({ title: 'Museum', start: null }) },
    ]);
    expect(read('Prepare 5pm call Friday', 'task')).toEqual([
      {
        kind: 'task',
        draft: expect.objectContaining({ title: 'Prepare 5pm call', due: '2027-01-01' }),
      },
    ]);
  });

  it('should keep a title when every word has a meaning, and skip blank text', () => {
    expect(read('Friday')[0]?.draft.title).toBe('Friday');
    expect(read('  ')).toEqual([]);
  });
});
