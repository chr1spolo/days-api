import { DateTime } from "luxon";
import axios from "axios";
import {
  HOLIDAYS_URL,
  BOGOTA_TZ,
  WORK_END_HOUR,
  WORK_START_HOUR,
  LUNCH_BREAK_DURATION_MS,
  LUNCH_END_HOUR,
  LUNCH_START_HOUR,
  TOTAL_BUSINESS_HOURS_PER_DAY,
} from "./contants";

let cachedHolidays: DateTime[] | null = null;

/**
 * Fetches the list of holidays from the API.
 * @returns A promise that resolves to an array of DateTime objects representing holidays.
 */
export const getHolidays = async (): Promise<DateTime[]> => {
  if (cachedHolidays) {
    return cachedHolidays;
  }

  try {
    const response = await axios.get(HOLIDAYS_URL);
    const holidays: string[] = response.data; // format "YYYY-MM-DD"

    cachedHolidays = holidays.map((holiday) =>
      DateTime.fromISO(holiday, { zone: BOGOTA_TZ })
    );

    return cachedHolidays;
  } catch (error) {
    console.error("Error fetching holidays:", error);
    // change this to force a retry on next call (soon)
    cachedHolidays = null;
    throw new Error("Failed to fetch holidays");
  }
};

/**
 * Checks if a given date is a holiday in Colombia.
 * @param date The date to check.
 * @param holidays The list of holidays to check against.
 * @returns True if the date is a holiday, false otherwise.
 */
export const isHoliday = (date: DateTime, holidays: DateTime[]): boolean => {
  return holidays.some(
    (holiday) =>
      holiday.hasSame(date, "day") &&
      holiday.hasSame(date, "month") &&
      holiday.hasSame(date, "year")
  );
};

/**
 * Checks if a given date is a working day (not a weekend or holiday).
 * @param date The date to check.
 * @param holidays The list of holidays to check against.
 * @returns True if the date is a working day, false otherwise.
 */
export const isWorkingDay = (date: DateTime, holidays: DateTime[]): boolean => {
  const dayOfWeek = date.weekday; // 1 (Monday) to 7 (Sunday)
  const isWeekend = dayOfWeek === 6 || dayOfWeek === 7; // Saturday or Sunday
  const isHolidayDate = isHoliday(date, holidays);

  /* 
  An other form to write it:
  return !(isWeekend || isHolidayDate);

  using conditionals:
    if (isWeekend || isHolidayDate) {
        return false;
    }
    return true;
  */

  return !isWeekend && !isHolidayDate; // to this condition be true, both must be false
};

export const adjustToNextWorkingTime = (
  date: DateTime,
  holidays: DateTime[]
): DateTime => {
  let adjustedDate = date;

  // If the date is on a weekend, move to the next Monday
  if (adjustedDate.weekday === 6) {
    adjustedDate = adjustedDate.plus({ days: 2 }); // Saturday to Monday
  } else if (adjustedDate.weekday === 7) {
    adjustedDate = adjustedDate.plus({ days: 1 }); // Sunday to Monday
  }

  // If the time is outside of working hours, move to the start of the next working day
  if (adjustedDate.hour < WORK_START_HOUR) {
    adjustedDate = adjustedDate.set({
      hour: WORK_START_HOUR,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
  } else if (adjustedDate.hour >= WORK_END_HOUR) {
    adjustedDate = adjustedDate
      .plus({ days: 1 })
      .set({ hour: WORK_START_HOUR, minute: 0, second: 0, millisecond: 0 });
  }

  // If the date is a holiday, move to the next working day
  while (isHoliday(adjustedDate, holidays)) {
    adjustedDate = adjustedDate
      .plus({ days: 1 })
      .set({ hour: WORK_START_HOUR, minute: 0, second: 0, millisecond: 0 });
  }

  // If the time falls within the lunch break, move to the end of the lunch break
  if (
    adjustedDate.hour >= LUNCH_START_HOUR &&
    adjustedDate.hour < LUNCH_END_HOUR
  ) {
    adjustedDate = adjustedDate.set({
      hour: LUNCH_END_HOUR,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
  } else {
    adjustedDate = adjustedDate.set({
      hour: adjustedDate.hour,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    console.log("Adjusted date to start of day:", adjustedDate.toISO());
  }

  return adjustedDate;
};
