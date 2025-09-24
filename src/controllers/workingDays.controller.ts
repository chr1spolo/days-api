import { Request, Response } from "express";
import { DateTime } from "luxon";
import {
  WorkingDaysQueryParams,
  ErrorWorkingDaysResponse,
  SuccessWorkingDaysResponse,
} from "../types/common";
import { calculateNextWorkingDate } from "../services/workingDays.services";
import { BOGOTA_TZ } from "../utils/contants";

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

  if (days && isNaN(Number(days as string))) {
    return res.status(400).json({
      error: "InvalidParameters",
      message: "'days' must be a positive integer.",
    });
  }

  if (hours && isNaN(Number(hours as string))) {
    return res.status(400).json({
      error: "InvalidParameters",
      message: "'hours' must be a positive integer.",
    });
  }

  const daysToAdd = days ? parseInt(days as string) : 0;
  const hoursToAdd = hours ? parseInt(hours as string) : 0;

  if (
    daysToAdd < 0 ||
    hoursToAdd < 0 ||
    isNaN(daysToAdd) ||
    isNaN(hoursToAdd)
  ) {
    return res.status(400).json({
      error: "InvalidParameters",
      message: "'days' and 'hours' must be positive integers.",
    });
  }

  let startDate: DateTime;
  if (date) {
    const parsedDate = DateTime.fromISO(date, { zone: "utc" }).setZone(
      BOGOTA_TZ
    );
    if (!parsedDate.isValid) {
      return res.status(400).json({
        error: "InvalidDate",
        message: "The provided date is not a valid ISO 8601 string.",
      });
    }
    startDate = parsedDate;
  } else {
    startDate = DateTime.local({ zone: BOGOTA_TZ });
  }

  try {
    const finalDate = await calculateNextWorkingDate(
      startDate,
      daysToAdd,
      hoursToAdd
    );

    const utcFinalDate = finalDate.setZone("utc").toISO({ suppressMilliseconds: true });

    if (!utcFinalDate) {
      return res.status(500).json({
        error: "CalculationError",
        message: "Failed to calculate the next working date.",
      });
    }

    return res.status(200).json({
      date: utcFinalDate,
    });
  } catch (err) {
    return res.status(500).json({
      error: "InternalServerError",
      message: "An unexpected error occurred during the calculation.",
    });
  }
};

export { getNextWorkingDate };
