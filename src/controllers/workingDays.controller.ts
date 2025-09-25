import { Request, Response } from "express";
import { DateTime } from "luxon";
import {
  WorkingDaysQueryParams,
  ErrorWorkingDaysResponse,
  SuccessWorkingDaysResponse,
} from "../types/common";
import { calculateNextWorkingDate } from "../services/workingDays.services";
import { BOGOTA_TZ } from "../utils/contants";
import { HolidayFetchError } from "../utils/working-date";

const getNextWorkingDate = async (
  req: Request<{}, {}, {}, WorkingDaysQueryParams>,
  res: Response<SuccessWorkingDaysResponse | ErrorWorkingDaysResponse>
): Promise<Response<SuccessWorkingDaysResponse | ErrorWorkingDaysResponse>> => {
  const { days, hours, date } = req.query;

  if (!days && !hours) {
    return res.status(400).json({
      error: "InvalidParameters",
      message: "At least 'days' or 'hours' must be provided.",
    });
  }

  // Parse and validate integers (must be positive integers > 0)
  const daysParsed = days !== undefined ? Number(days) : undefined;
  const hoursParsed = hours !== undefined ? Number(hours) : undefined;

  if (
    daysParsed !== undefined &&
    (!Number.isInteger(daysParsed) || daysParsed <= 0)
  ) {
    return res.status(400).json({
      error: "InvalidParameters",
      message: "'days' must be a positive integer.",
    });
  }

  if (
    hoursParsed !== undefined &&
    (!Number.isInteger(hoursParsed) || hoursParsed <= 0)
  ) {
    return res.status(400).json({
      error: "InvalidParameters",
      message: "'hours' must be a positive integer.",
    });
  }

  const daysToAdd = daysParsed ?? 0;
  const hoursToAdd = hoursParsed ?? 0;

  let startDate: DateTime;
  if (date) {
    const parsedDate = DateTime.fromISO(date, { zone: "utc" });
    if (!parsedDate.isValid) {
      return res.status(400).json({
        error: "InvalidDate",
        message: "The provided date is not a valid ISO 8601 string.",
      });
    }
    // convert to Bogota timezone for business logic
    startDate = parsedDate.setZone(BOGOTA_TZ);
  } else {
    startDate = DateTime.now().setZone(BOGOTA_TZ);
  }

  try {
    const finalDate = await calculateNextWorkingDate(
      startDate,
      daysToAdd,
      hoursToAdd
    );
    console.log(finalDate.toString());
    // Ensure result is returned in UTC ISO 8601 with trailing Z and no milliseconds
    const utcFinal = finalDate.setZone("utc");
    const utcFinalDate = utcFinal.toISO({ suppressMilliseconds: true });
    if (!utcFinalDate) {
      return res.status(500).json({
        error: "CalculationError",
        message: "Failed to calculate the next working date.",
      });
    }

    // luxon toISO with UTC zone should produce Z-suffixed string
    return res.status(200).json({ date: utcFinalDate });
  } catch (err) {
    if (err instanceof HolidayFetchError) {
      return res.status(503).json({
        error: "ServiceUnavailable",
        message: "Failed to fetch holidays.",
      });
    }

    return res.status(500).json({
      error: "InternalServerError",
      message: "An unexpected error occurred during the calculation.",
    });
  }
};

export { getNextWorkingDate };
