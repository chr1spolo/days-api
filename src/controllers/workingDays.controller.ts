import { Request, Response } from "express";
import { getNextWorkingDateSerializer } from "../serializers/getNextWorkingDate.serializer";

const getNextWorkingDate: (
  req: Request,
  res: Response
) => Response<any, Record<string, any>> = (req, res) => {
  const params = req.query as { date?: string };
  const isValid = getNextWorkingDateSerializer(params);

  if (isValid !== true) {
    return res.status(400).json({ error: isValid });
  }

  const { date } = params;

  if (!date) {
    return res.status(400).json({ error: "Date query parameter is required" });
  }

  const inputDate: Date = new Date(date);
  if (isNaN(inputDate.getTime())) {
    return res.status(400).json({ error: "Invalid date format" });
  }

  // Example logic to calculate the next working date
  const nextWorkingDate: Date = new Date(inputDate);

  return res.json({
    nextWorkingDate: nextWorkingDate.toISOString().split("T")[0],
  });
};

export { getNextWorkingDate };
