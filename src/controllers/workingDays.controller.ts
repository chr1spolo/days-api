import { Request, Response } from "express";
import { getNextWorkingDateSerializer } from "../serializers/getNextWorkingDate.serializer";
import { IErrorResponse, IRequestParams, ISuccessResponse } from "../types/api";

const getNextWorkingDate: (
  req: Request<{}, {}, {}, IRequestParams>,
  res: Response<ISuccessResponse | IErrorResponse>
) => Response<ISuccessResponse | IErrorResponse> = (req, res) => {
  const params = req.query;
  const resultValid = getNextWorkingDateSerializer(params);

  if (typeof resultValid === "string") {
    return res.status(400).json({
      error: "InvalidParameters",
      message: resultValid,
    });
  }

  const { date } = resultValid;

  const inputDate: Date = new Date(date);
  if (isNaN(inputDate.getTime())) {
    return res
      .status(400)
      .json({ error: "InvalidParameters", message: "Invalid date format" });
  }

  // Example logic to calculate the next working date
  const nextWorkingDate: Date = new Date(inputDate);

  return res.json({
    date: nextWorkingDate.toISOString().split("T")[0],
  });
};

export { getNextWorkingDate };
