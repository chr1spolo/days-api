const BOGOTA_TZ = "America/Bogota";

const WORK_START_HOUR = 8;
const WORK_END_HOUR = 17;
const LUNCH_START_HOUR = 12;
const LUNCH_END_HOUR = 13;
const LUNCH_BREAK_DURATION_MS =
  (LUNCH_END_HOUR - LUNCH_START_HOUR) * 60 * 60 * 1000; // 1 hour in milliseconds
const TOTAL_BUSINESS_HOURS_PER_DAY =
  WORK_END_HOUR - WORK_START_HOUR - (LUNCH_END_HOUR - LUNCH_START_HOUR); // 8 hours - 1 hour lunch = 7 hours per day
const HOLIDAYS_URL = "https://content.capta.co/Recruitment/WorkingDays.json";

export {
  BOGOTA_TZ,
  WORK_START_HOUR,
  WORK_END_HOUR,
  LUNCH_START_HOUR,
  LUNCH_END_HOUR,
  LUNCH_BREAK_DURATION_MS,
  TOTAL_BUSINESS_HOURS_PER_DAY,
  HOLIDAYS_URL,
};
