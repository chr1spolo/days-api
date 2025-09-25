import { DateTime } from "luxon";
import axios from "axios";
import {
  HOLIDAYS_URL,
  BOGOTA_TZ,
  WORK_END_HOUR,
  WORK_START_HOUR,
  LUNCH_END_HOUR,
  LUNCH_START_HOUR,
} from "./contants";

/**
 * Custom error for holiday fetch failures so callers can map to 503
 * @class HolidayFetchError
 * @extends {Error}
 * @example
 * throw new HolidayFetchError("Failed to fetch holidays");
 */
export class HolidayFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HolidayFetchError";
  }
}

let cachedHolidays: DateTime[] | null = null;
let cachedAt: DateTime | null = null;
const HOLIDAYS_TTL_HOURS = 24; // refresh once a day

/**
 * Fetches the list of holidays from the API.
 * Returns DateTime[] in BOGOTA timezone.
 * @async await getHolidays()
 * @throws {HolidayFetchError} when fetch fails
 * @returns {Promise<DateTime[]>} array of holidays as DateTime in BOGOTA_TZ
 * @example
 * const holidays = await getHolidays();
 */
export const getHolidays = async (): Promise<DateTime[]> => {
  const now = DateTime.now().setZone(BOGOTA_TZ);
  if (cachedHolidays && cachedAt) {
    const diff = now.diff(cachedAt, "hours").hours;
    if (diff < HOLIDAYS_TTL_HOURS) {
      return cachedHolidays;
    }
  }

  try {
    const response = await axios.get(HOLIDAYS_URL);
    const holidays: string[] = response.data; // expected array of "YYYY-MM-DD"

    cachedHolidays = holidays.map((holiday) =>
      DateTime.fromISO(holiday, { zone: BOGOTA_TZ })
    );
    cachedAt = now;

    return cachedHolidays;
  } catch (error) {
    // don't keep stale cache
    cachedHolidays = null;
    cachedAt = null;
    throw new HolidayFetchError("Failed to fetch holidays");
  }
};

/**
 * Checks if a given date is a holiday in Colombia.
 * Comparison is done by ISO date (YYYY-MM-DD) in BOGOTA timezone.
 * @param {DateTime} date - The date to check.
 * @param {DateTime[]} holidays - Array of holiday DateTimes in BOGOTA_TZ.
 * @returns {boolean} True if the date is a holiday, false otherwise.
 * @example
 * const holidays = await getHolidays();
 * const isHoliday = isHoliday(DateTime.local(), holidays);
 */
export const isHoliday = (date: DateTime, holidays: DateTime[]): boolean => {
  const iso = date.setZone(BOGOTA_TZ).toISODate();
  return holidays.some((h) => h.toISODate() === iso);
};

/**
 * Checks if a given date is a working day (not a weekend or holiday).
 * @param {DateTime} date - The date to check.
 * @param {DateTime[]} holidays - Array of holiday DateTimes in BOGOTA_TZ.
 * @returns {boolean} True if the date is a working day, false otherwise.
 * @example
 * const holidays = await getHolidays();
 * const isWorkDay = isWorkingDay(DateTime.local(), holidays);
 */
export const isWorkingDay = (date: DateTime, holidays: DateTime[]): boolean => {
  const weekday = date.setZone(BOGOTA_TZ).weekday; // 1 (Mon) - 7 (Sun)
  const isWeekend = weekday === 6 || weekday === 7; // Sat or Sun
  return !isWeekend && !isHoliday(date, holidays);
};

/**
 * Returns the previous working day (date decreased by 1 day until it's a working day).
 * The returned DateTime will preserve local time from the input unless overridden by caller.
 * @param {DateTime} date - The starting date.
 * @param {DateTime[]} holidays - Array of holiday DateTimes in BOGOTA_TZ.
 * @returns {DateTime} The previous working day.
 * @example
 * const holidays = await getHolidays();
 * const prevWorkDay = previousWorkingDay(DateTime.local(), holidays);
 */
export const previousWorkingDay = (
  date: DateTime,
  holidays: DateTime[]
): DateTime => {
  let d = date;
  d = d.minus({ days: 1 });
  while (!isWorkingDay(d, holidays)) {
    d = d.minus({ days: 1 });
  }
  return d;
};

/**
 * Returns the next working day (date increased by 1 day until it's a working day).
 * The returned DateTime will preserve local time from the input unless overridden by caller.
 * @param {DateTime} date - The starting date.
 * @param {DateTime[]} holidays - Array of holiday DateTimes in BOGOTA_TZ.
 * @returns {DateTime} The next working day.
 * @example
 * const holidays = await getHolidays();
 * const nextWorkDay = nextWorkingDay(DateTime.local(), holidays);
 */
export const nextWorkingDay = (
  date: DateTime,
  holidays: DateTime[]
): DateTime => {
  let d = date;
  d = d.plus({ days: 1 });
  while (!isWorkingDay(d, holidays)) {
    d = d.plus({ days: 1 });
  }
  return d;
};

/**
 * Normalize start date by approximating backwards to the last valid working instant.
 * Rules implemented:
 * - If date is weekend/holiday -> move backward to previous working day at WORK_END_HOUR:00
 * - If time >= WORK_END_HOUR -> set to WORK_END_HOUR (same day) unless that day is non-working, in which case move to previous working day's WORK_END_HOUR
 * - If time < WORK_START_HOUR -> move to previous working day's WORK_END_HOUR
 * - If time in lunch (>= LUNCH_START_HOUR && < LUNCH_END_HOUR) -> set to LUNCH_START_HOUR on same day
 * - If inside working blocks (morning/afternoon) -> keep exact time (preserve minutes/seconds)
 * @param {DateTime} date - The date to normalize (in BOGOTA_TZ).
 * @param {DateTime[]} holidays - Array of holiday DateTimes in BOGOTA_TZ.
 * @returns {DateTime} The normalized start date in BOGOTA_TZ.
 * @example
 * const holidays = await getHolidays();
 * const normalized = normalizeStartDateBackward(DateTime.local(), holidays);
 */
export const normalizeStartDateBackward = (
  date: DateTime,
  holidays: DateTime[]
): DateTime => {
  let d = date;

  // If day is weekend or holiday, move backward to previous working day and set to WORK_END_HOUR
  if (!isWorkingDay(d, holidays)) {
    const prev = previousWorkingDay(d, holidays);
    return prev.set({
      hour: WORK_END_HOUR,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
  }

  const hour = d.hour;

  // If time is after or equal to work end -> snap to work end same day
  if (hour >= WORK_END_HOUR) {
    return d.set({ hour: WORK_END_HOUR, minute: 0, second: 0, millisecond: 0 });
  }

  // If time is before work start -> go to previous working day's work end
  if (hour < WORK_START_HOUR) {
    const prev = previousWorkingDay(d, holidays);
    return prev.set({
      hour: WORK_END_HOUR,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
  }

  // If time is within lunch -> snap backward to lunch start
  if (hour >= LUNCH_START_HOUR && hour < LUNCH_END_HOUR) {
    return d.set({
      hour: LUNCH_START_HOUR,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
  }

  // Otherwise: inside working hours (morning or afternoon), keep exact time (preserve minutes/seconds)
  return d;
};

/**
 * Adds working minutes to a DateTime considering working hours, lunch and weekends/holidays.
 * - date must be in BOGOTA_TZ
 * - returns DateTime in BOGOTA_TZ
 * - if start date is outside working hours, it will be moved forward to the next working time block
 * - weekends and holidays are skipped
 * @param {DateTime} start - The starting DateTime in BOGOTA_TZ.
 * @param {number} minutesToAdd - The number of working minutes to add.
 * @param {DateTime[]} holidays - Array of holiday DateTimes in BOGOTA_TZ.
 * @returns {DateTime} The resulting DateTime after adding the working minutes, in BOGOTA_TZ.
 * @example
 * const holidays = await getHolidays();
 * const result = addWorkingMinutes(DateTime.local(), 150, holidays);
 */
export const addWorkingMinutes = (
  start: DateTime,
  minutesToAdd: number,
  holidays: DateTime[]
): DateTime => {
  let current = start;
  let remaining = minutesToAdd;

  const minutesUntil = (
    from: DateTime,
    toHour: number,
    toMinute = 0
  ): number => {
    const target = from.set({
      hour: toHour,
      minute: toMinute,
      second: 0,
      millisecond: 0,
    });
    const diff = target.diff(from, "minutes").minutes;
    return diff > 0 ? Math.floor(diff) : 0;
  };

  while (remaining > 0) {
    // If current is not a working day or outside working hours, move to next working day's work start or same-day block
    if (!isWorkingDay(current, holidays)) {
      current = nextWorkingDay(current, holidays).set({
        hour: WORK_START_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      continue;
    }

    const h = current.hour;

    // If before work start -> move to work start
    if (h < WORK_START_HOUR) {
      current = current.set({
        hour: WORK_START_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      continue;
    }

    // If in lunch -> jump to lunch end
    if (h >= LUNCH_START_HOUR && h < LUNCH_END_HOUR) {
      current = current.set({
        hour: LUNCH_END_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      continue;
    }

    // If at or after work end -> jump to next working day start
    if (h >= WORK_END_HOUR) {
      current = nextWorkingDay(current, holidays).set({
        hour: WORK_START_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      continue;
    }

    // Now we are inside a working block. Determine available minutes until next boundary (lunch or end of day)
    let available = 0;
    if (h < LUNCH_START_HOUR) {
      // morning block
      available = minutesUntil(current, LUNCH_START_HOUR);
    } else {
      // afternoon block
      available = minutesUntil(current, WORK_END_HOUR);
    }

    if (available >= remaining) {
      current = current.plus({ minutes: remaining });
      remaining = 0;
      break;
    }

    // consume available and move to next block
    current = current.plus({ minutes: available });
    remaining -= available;

    // If we just finished at lunch start -> jump to lunch end
    if (current.hour === LUNCH_START_HOUR && current.minute === 0) {
      current = current.set({
        hour: LUNCH_END_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
    }

    // If we finished at end of day -> move to next working day's start
    if (current.hour >= WORK_END_HOUR) {
      current = nextWorkingDay(current, holidays).set({
        hour: WORK_START_HOUR,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
    }
  }

  return current;
};
