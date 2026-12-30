declare const localDateBrand: unique symbol;

/** A calendar day as `YYYY-MM-DD`, free of time zones (ADR-004). */
export type LocalDate = string & { readonly [localDateBrand]: true };

const MS_PER_DAY = 86_400_000;
const PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== 'string' || !PATTERN.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && fromUtcTime(time) === value;
}

export function localDate(value: string): LocalDate {
  if (!isLocalDate(value)) throw new Error(`Not a valid day: ${value}`);
  return value;
}

/** The day shown on the device's own calendar at that instant. */
export function toLocalDate(instant: Date): LocalDate {
  return fromUtcTime(Date.UTC(instant.getFullYear(), instant.getMonth(), instant.getDate()));
}

export function addDays(day: LocalDate, amount: number): LocalDate {
  return fromUtcTime(toUtcTime(day) + amount * MS_PER_DAY);
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return (toUtcTime(to) - toUtcTime(from)) / MS_PER_DAY;
}

/** The Monday of the week that contains the day. */
export function startOfWeek(day: LocalDate): LocalDate {
  const sundayBased = new Date(toUtcTime(day)).getUTCDay();
  return addDays(day, -((sundayBased + 6) % 7));
}

/** Midnight UTC, for formatting with `timeZone: 'UTC'`. */
export function toUtcDate(day: LocalDate): Date {
  return new Date(toUtcTime(day));
}

function toUtcTime(day: LocalDate): number {
  return Date.parse(`${day}T00:00:00Z`);
}

function fromUtcTime(time: number): LocalDate {
  return new Date(time).toISOString().slice(0, 10) as LocalDate;
}
