export const STATS_TABS = [
  'summary',
  'trends',
  'weekdays',
  'connections',
  'life',
  'goals',
] as const;
export type StatsTab = (typeof STATS_TABS)[number];
