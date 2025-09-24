export interface IRequestParams {
  days?: number;
  hours?: number;
  date?: string; // UTC ISO 8601 string
}

export interface ISuccessResponse {
  date: string; // Result date in UTC ISO 8601
}

export interface IErrorResponse {
  error: string;
  message: string;
}
