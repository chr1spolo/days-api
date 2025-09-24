export interface WorkingDaysQueryParams {
  days?: number | string;
  hours?: number | string;
  date?: string; // UTC ISO 8601 string
}

export interface SuccessWorkingDaysResponse {
  date: string; // Result date in UTC ISO 8601
}

export interface ErrorWorkingDaysResponse {
  error: string;
  message: string;
}