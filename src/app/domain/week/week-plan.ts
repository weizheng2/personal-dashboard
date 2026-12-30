import { LocalDate } from '../dates/local-date';

export const BALANCE_AREAS = [
  'health',
  'mind',
  'work',
  'money',
  'home',
  'people',
  'fun',
  'learning',
] as const;
export type BalanceArea = (typeof BALANCE_AREAS)[number];

/** From 1 to 10 for each part of life. Zero means it isn't rated. */
export type Balance = Readonly<Record<BalanceArea, number>>;

export interface WeekPlan {
  readonly monday: LocalDate;
  readonly focus: string;
  readonly balance: Balance;
}

export interface BalanceSummary {
  readonly average: number;
  readonly lowest: BalanceArea;
}

export const UNRATED: Balance = {
  health: 0,
  mind: 0,
  work: 0,
  money: 0,
  home: 0,
  people: 0,
  fun: 0,
  learning: 0,
};

export function weekOn(weeks: readonly WeekPlan[], monday: LocalDate): WeekPlan {
  return weeks.find((week) => week.monday === monday) ?? { monday, focus: '', balance: UNRATED };
}

export function changeWeek(
  weeks: readonly WeekPlan[],
  monday: LocalDate,
  change: Partial<Omit<WeekPlan, 'monday'>>,
): WeekPlan[] {
  const changed = { ...weekOn(weeks, monday), ...change };
  return [...weeks.filter((week) => week.monday !== monday), changed].sort((a, b) =>
    a.monday < b.monday ? -1 : 1,
  );
}

export function summariseBalance(balance: Balance): BalanceSummary | null {
  const rated = BALANCE_AREAS.filter((area) => balance[area] > 0);
  const [first] = rated;
  if (first === undefined) return null;
  return {
    average: rated.reduce((sum, area) => sum + balance[area], 0) / rated.length,
    lowest: rated.reduce((low, area) => (balance[area] < balance[low] ? area : low), first),
  };
}

/** The newest rated week up to the given one, so the picture stays until you rate again. */
export function latestBalance(weeks: readonly WeekPlan[], monday: LocalDate): Balance {
  const rated = weeks.filter(
    (week) => week.monday <= monday && summariseBalance(week.balance) !== null,
  );
  return rated.at(-1)?.balance ?? UNRATED;
}
