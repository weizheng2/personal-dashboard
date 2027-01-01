import { BALANCE_AREAS, BalanceArea, WeekPlan } from '@modules/progress/domain/week-plan';
import { addDays, LocalDate, startOfWeek } from '@shared/domain/local-date';
import { correlate, Correlation, known, mean, Pair } from './statistics';
import { Span, StatsPeriod } from './stats-period';

/** Weeks are fewer than days, so this says less than it does for habits. */
export const MIN_WEEKS = 8;

export interface AreaTrend {
  readonly area: BalanceArea;
  /** One for each week, `null` when it wasn't rated. */
  readonly ratings: readonly (number | null)[];
  readonly average: number | null;
  /** The average of the weeks before. */
  readonly previous: number | null;
  /** How it moves with happiness. */
  readonly happiness: Correlation | null;
}

export interface AreaTrends {
  readonly mondays: readonly LocalDate[];
  readonly areas: readonly AreaTrend[];
}

type AreaPeriod = Pick<StatsPeriod, 'first' | 'last' | 'previous'>;

/** The weeks that ended in the period. */
export function areaTrends(weeks: readonly WeekPlan[], period: AreaPeriod): AreaTrends {
  const plans = new Map(weeks.map((week) => [week.monday, week.balance]));
  const ratingsOf = (area: BalanceArea, mondays: readonly LocalDate[]) =>
    mondays.map((monday) => plans.get(monday)?.[area] || null);

  const mondays = mondaysIn(period);
  const before = mondaysIn(period.previous);
  const happiness = ratingsOf('happiness', mondays);
  return {
    mondays,
    areas: BALANCE_AREAS.map((area) => {
      const ratings = ratingsOf(area, mondays);
      const pairs = ratings.flatMap((rating, index): Pair[] => {
        const other = happiness[index] ?? null;
        return rating === null || other === null ? [] : [[rating, other]];
      });
      return {
        area,
        ratings,
        average: mean(known(ratings)),
        previous: mean(known(ratingsOf(area, before))),
        happiness: area === 'happiness' ? null : correlate(pairs, MIN_WEEKS),
      };
    }),
  };
}

function mondaysIn({ first, last }: Span): LocalDate[] {
  const mondays: LocalDate[] = [];
  for (let day = startOfWeek(first); addDays(day, 6) <= last; day = addDays(day, 7)) {
    mondays.push(day);
  }
  return mondays;
}
