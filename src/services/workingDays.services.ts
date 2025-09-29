import { DateTime } from "luxon";
import {
  normalizeStartDateBackward,
  getHolidays,
  nextWorkingDay,
  addWorkingMinutes,
} from "../utils/working-date";
import {
  WORK_END_HOUR,
  LUNCH_START_HOUR,
  LUNCH_END_HOUR,
  WORK_START_HOUR,
} from "../utils/contants";

/**
 * Calculates the next working date given a start date, number of days and hours to add.
 * Considers weekends, holidays, and working hours.
 * @param startDate The initial date from which to calculate the next working date.
 * @param daysToAdd Number of working days to add.
 * @param hoursToAdd Number of working hours to add.
 * @returns The next working date after adding the specified days and hours.
 */
export const calculateNextWorkingDate = async (
  startDate: DateTime,
  daysToAdd: number,
  hoursToAdd: number
): Promise<DateTime> => {


  if (startDate !== undefined && !startDate.isValid) {
    throw new Error("startDate must be a valid DateTime");
  }

  const holidays = await getHolidays();

  // Normalize start date by snapping backward to last valid working instant
  let current = normalizeStartDateBackward(startDate, holidays);

  // Add working days (preserve anchor time where reasonable)
  if (daysToAdd > 0) {
    const anchorHour = current.hour;
    const anchorMinute = current.minute;
    const anchorSecond = current.second;

    let added = 0;
    while (added < daysToAdd) {
      // move to next working day (skips weekends/holidays)
      let candidate = nextWorkingDay(current, holidays);

      // set candidate time to anchor
      candidate = candidate.set({
        hour: anchorHour,
        minute: anchorMinute,
        second: anchorSecond,
        millisecond: 0,
      });

      // If anchor lands in lunch, snap to lunch start on that day
      if (
        candidate.hour >= LUNCH_START_HOUR &&
        candidate.hour < LUNCH_END_HOUR
      ) {
        candidate = candidate.set({
          hour: LUNCH_START_HOUR,
          minute: 0,
          second: 0,
          millisecond: 0,
        });
      }

      // If anchor before work start or after work end, clamp to work bounds
      if (candidate.hour < WORK_START_HOUR) {
        candidate = candidate.set({
          hour: WORK_START_HOUR,
          minute: 0,
          second: 0,
          millisecond: 0,
        });
      }
      if (candidate.hour >= WORK_END_HOUR) {
        candidate = candidate.set({
          hour: WORK_END_HOUR,
          minute: 0,
          second: 0,
          millisecond: 0,
        });
      }

      current = candidate;
      added++;
    }
  } else {
    if (daysToAdd < 0) {
      throw new Error("daysToAdd must be a non-negative integer");
    }
  }

  // Add hours as minutes with fine-grained block logic
  if (hoursToAdd > 0) {
    const minutesToAdd = hoursToAdd * 60;
    current = addWorkingMinutes(current, minutesToAdd, holidays);
  } else {
    if (hoursToAdd < 0) {
      throw new Error("hoursToAdd must be a non-negative integer");
    }
  }

  return current;
};
