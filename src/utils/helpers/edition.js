import { ANALYSIS_EDITIONS } from '@/app/constants/app-constants';
import { beirutMinutesOfDay } from '@/utils/helpers/date';

/**
 * The edition in force at `date`: the latest analysis run at or before that Beirut minute.
 * Before the first run of the day the previous day's last edition is still current.
 */
export function currentEdition(date = new Date()) {
  const minutes = beirutMinutesOfDay(date) ?? 0;
  const sorted = [...ANALYSIS_EDITIONS].sort((a, b) => a.minutes - b.minutes);
  const index = sorted.findLastIndex((edition) => edition.minutes <= minutes);
  const current = index === -1 ? sorted[sorted.length - 1] : sorted[index];
  const next = sorted[(sorted.indexOf(current) + 1) % sorted.length];
  return { current, next };
}
