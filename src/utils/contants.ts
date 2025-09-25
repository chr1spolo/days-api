export const BOGOTA_TZ: string = "America/Bogota";

export const WORK_START_HOUR: number = 8;
export const WORK_END_HOUR: number = 17;
export const LUNCH_START_HOUR: number = 12;
export const LUNCH_END_HOUR: number = 13;
export const LUNCH_BREAK_DURATION_MS: number =
  (LUNCH_END_HOUR - LUNCH_START_HOUR) * 60 * 60 * 1000; // 1 hour in milliseconds
export const TOTAL_BUSINESS_HOURS_PER_DAY: number =
  WORK_END_HOUR - WORK_START_HOUR - (LUNCH_END_HOUR - LUNCH_START_HOUR); // 8 hours - 1 hour lunch = 7 hours per day
export const HOLIDAYS_URL: string =
  "https://content.capta.co/Recruitment/WorkingDays.json";
