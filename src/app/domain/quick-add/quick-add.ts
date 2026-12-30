import { CalendarEvent, MINUTES_PER_DAY } from '../calendar/calendar-event';
import { addDays, isLocalDate, LocalDate, startOfWeek } from '../dates/local-date';
import { Task } from '../tasks/task';

export type TaskDraft = Pick<Task, 'title' | 'project' | 'due' | 'important'>;
export type EventDraft = Pick<CalendarEvent, 'title' | 'date' | 'start' | 'minutes' | 'repeat'>;
export type QuickAddItem =
  | { readonly kind: 'task'; readonly draft: TaskDraft }
  | { readonly kind: 'event'; readonly draft: EventDraft };

/** `auto` makes an event when there is a time or a repetition, and a task otherwise. */
export type QuickAddTarget = 'auto' | 'task' | 'event';

const DEFAULT_MINUTES = 60;
const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const FULL_DAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day';
const SHORT_DAY = '(?:mon|tues?|wed|thu(?:rs?)?|fri|sat|sun)';
const ANY_DAY = `(?:${FULL_DAY}|${SHORT_DAY})`;
const MONTH =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const LEAD = '(?:(?:on|by|due)\\s+)?';
const END = '(?=[\\s,.]|$)';

const TWELVE_HOURS = pattern(`\\s(?:at\\s+)?(1[0-2]|0?[1-9])(?:[:.]([0-5]\\d))?\\s*(am|pm)${END}`);
const FULL_CLOCK = pattern(`\\s(?:at\\s+)?([01]?\\d|2[0-3]):([0-5]\\d)${END}`);
const DURATION = pattern(
  `\\sfor\\s+(\\d+(?:\\.\\d+)?|an?)\\s*(h|hrs?|hours?|m|mins?|minutes?)${END}`,
);
const EVERY = pattern(
  `\\severy\\s+(day|${ANY_DAY}(?:(?:\\s*[,&]\\s*|\\s+and\\s+|\\s+)${ANY_DAY})*)${END}`,
);
const DAY_THEN_MONTH = pattern(`\\s${LEAD}(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}${END}`);
const MONTH_THEN_DAY = pattern(`\\s${LEAD}${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?${END}`);
const NEAR_DAY = pattern(`\\s${LEAD}(today|tonight|tomorrow)${END}`);
const NAMED_DAY = pattern(`\\s${LEAD}(next\\s+)?(${FULL_DAY})${END}`);
// "Sat" and "sun" are also words, so short names need a lead or the end of the text.
const LEAD_SHORT_DAY = pattern(`\\s(?:on|by|due|next)\\s+(${SHORT_DAY})${END}`);
const LAST_SHORT_DAY = pattern(`\\s(${SHORT_DAY})\\s*$`);

/** Understands "Dentist Friday 5pm", "Swim every Tue and Fri 6:30am" or "Send draft Monday #Site !". */
export function parseQuickAdd(
  text: string,
  today: LocalDate,
  target: QuickAddTarget = 'auto',
): QuickAddItem[] {
  const original = text.replace(/\s+/g, ' ').trim();
  if (!original) return [];
  const rest = new Remaining(original);

  const project = rest.take(/\s#([\p{L}\p{N}][\p{L}\p{N}_-]*)/u)?.[1]?.replace(/[-_]/g, ' ') ?? '';
  const important = rest.take(/\s!+(?=\s|$)/) !== null;
  const isTask = target === 'task' || (target === 'auto' && (project !== '' || important));

  const start = isTask ? null : takeTime(rest);
  const minutes = start === null ? DEFAULT_MINUTES : takeDuration(rest, start);
  const every = isTask ? undefined : rest.take(EVERY)?.[1]?.toLowerCase();
  const day = every === undefined ? takeDay(rest, today) : null;
  const title = rest.title() || original;

  if (isTask || (target === 'auto' && start === null && every === undefined)) {
    return [{ kind: 'task', draft: { title, project, due: day, important } }];
  }
  const event = (date: LocalDate, repeat: EventDraft['repeat']): QuickAddItem => ({
    kind: 'event',
    draft: { title, date, start, minutes, repeat },
  });
  if (every === undefined) return [event(day ?? today, 'never')];
  if (every === 'day') return [event(today, 'daily')];
  const names = every.match(new RegExp(ANY_DAY, 'g')) ?? [];
  const dates = new Set(names.map((name) => nextWeekday(name, today)));
  return [...dates].sort().map((date) => event(date, 'weekly'));
}

/** The words that are left once the parts with a meaning are taken out. */
class Remaining {
  private text: string;

  constructor(text: string) {
    this.text = ` ${text}`;
  }

  take(part: RegExp): RegExpExecArray | null {
    const match = part.exec(this.text);
    if (match) this.text = this.text.replace(match[0], ' ');
    return match;
  }

  title(): string {
    const title = this.text
      .replace(/\s+/g, ' ')
      .replace(/^[\s,.]+|[\s,.]+$/g, '')
      .replace(/\s(?:on|at|by|and)$/i, '');
    return title.charAt(0).toUpperCase() + title.slice(1);
  }
}

function takeTime(rest: Remaining): number | null {
  const twelve = rest.take(TWELVE_HOURS);
  if (twelve) {
    const hour = (Number(twelve[1]) % 12) + (twelve[3]?.toLowerCase() === 'pm' ? 12 : 0);
    return hour * 60 + Number(twelve[2] ?? 0);
  }
  const full = rest.take(FULL_CLOCK);
  return full ? Number(full[1]) * 60 + Number(full[2]) : null;
}

function takeDuration(rest: Remaining, start: number): number {
  const match = rest.take(DURATION);
  const amount = /^a/i.test(match?.[1] ?? '') ? 1 : Number(match?.[1]);
  const wanted = match
    ? Math.round(amount * (/^h/i.test(match[2] ?? '') ? 60 : 1))
    : DEFAULT_MINUTES;
  return Math.max(1, Math.min(wanted, MINUTES_PER_DAY - start));
}

function takeDay(rest: Remaining, today: LocalDate): LocalDate | null {
  const near = rest.take(NEAR_DAY)?.[1]?.toLowerCase();
  if (near !== undefined) return near === 'tomorrow' ? addDays(today, 1) : today;

  const dayFirst = rest.take(DAY_THEN_MONTH);
  if (dayFirst) return nextDate(dayFirst[2] ?? '', dayFirst[1] ?? '', today);
  const monthFirst = rest.take(MONTH_THEN_DAY);
  if (monthFirst) return nextDate(monthFirst[1] ?? '', monthFirst[2] ?? '', today);

  const named = rest.take(NAMED_DAY);
  if (named?.[2] !== undefined) {
    return named[1] === undefined
      ? nextWeekday(named[2], today)
      : addDays(startOfWeek(today), 7 + weekdayIndex(named[2]));
  }
  const short = (rest.take(LEAD_SHORT_DAY) ?? rest.take(LAST_SHORT_DAY))?.[1];
  return short === undefined ? null : nextWeekday(short, today);
}

/** The next time that date comes round, or `null` when it doesn't exist, such as 31 June. */
function nextDate(month: string, day: string, today: LocalDate): LocalDate | null {
  const monthNumber = MONTHS.indexOf(month.slice(0, 3).toLowerCase()) + 1;
  const thisYear = Number(today.slice(0, 4));
  // Eight years always include a leap day.
  for (let year = thisYear; year <= thisYear + 8; year++) {
    const date = `${year}-${String(monthNumber).padStart(2, '0')}-${day.padStart(2, '0')}`;
    if (isLocalDate(date) && date >= today) return date;
  }
  return null;
}

/** Today counts, so "Friday" on a Friday is today. */
function nextWeekday(name: string, today: LocalDate): LocalDate {
  const inThisWeek = addDays(startOfWeek(today), weekdayIndex(name));
  return inThisWeek < today ? addDays(inThisWeek, 7) : inThisWeek;
}

function weekdayIndex(name: string): number {
  return WEEKDAYS.indexOf(name.slice(0, 3).toLowerCase());
}

function pattern(source: string): RegExp {
  return new RegExp(source, 'i');
}
