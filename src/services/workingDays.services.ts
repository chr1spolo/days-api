import { DateTime } from "luxon";
import {
  adjustToNextWorkingTime,
  getHolidays,
  isWorkingDay,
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
  const holidays = await getHolidays();
  let normalizedDate = adjustToNextWorkingTime(startDate, holidays);

  // Add working days
  let daysAdded = 0;
  while (daysAdded < daysToAdd) {
    normalizedDate = normalizedDate.plus({ days: 1 });
    const isValidDate = isWorkingDay(normalizedDate, holidays);
    if (isValidDate) {
      daysAdded++;
    }
  }

  // Add working hours
  let hoursRemaining = hoursToAdd;
  while (hoursRemaining > 0) {
    normalizedDate = normalizedDate.plus({ hours: 1 });
    const isValidDate = isWorkingDay(normalizedDate, holidays);
    if (isValidDate) {
      // Check if within working hours and not during lunch break
      if (
        normalizedDate.hour >= WORK_START_HOUR &&
        normalizedDate.hour < WORK_END_HOUR &&
        !(
          normalizedDate.hour >= LUNCH_START_HOUR &&
          normalizedDate.hour < LUNCH_END_HOUR
        )
      ) {
        hoursRemaining--;
      }
    }
  }

  // Final adjustment to ensure the date is within working hours
  normalizedDate = adjustToNextWorkingTime(normalizedDate, holidays);

  return normalizedDate;
};
