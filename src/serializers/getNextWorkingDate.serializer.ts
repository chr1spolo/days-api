/**
 * Serializer for validating the input data for getting the next working date.
 * @param data - The input data to validate.
 * @returns True if the data is valid, otherwise an error message.
 */
const getNextWorkingDateSerializer = (data: {
  date?: string;
  day?: string | number;
  hours?: string | number;
}):
  | {
      date: string;
      day: string | number;
      hours: string | number;
    }
  | string => {
  try {
    const { date, day, hours } = data;

    if (!date) {
      throw new Error("The 'date' field is required.");
    }

    if (!day) {
      throw new Error("The 'day' field is required.");
    }

    if (!hours) {
      throw new Error("The 'hours' field is required.");
    }

    if (typeof date !== "string") {
      throw new Error("The 'date' field must be a string.");
    }

    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      throw new Error(
        "The 'date' field must be a valid date string in ISO 8601 format."
      );
    }

    if (
      day !== undefined &&
      typeof day !== "number" &&
      typeof day !== "string"
    ) {
      throw new Error(
        "The 'day' field must be a number or string if provided."
      );
    }

    if (
      hours !== undefined &&
      typeof hours !== "number" &&
      typeof hours !== "string"
    ) {
      throw new Error(
        "The 'hours' field must be a number or string if provided."
      );
    }

    return {
      date,
      day: day,
      hours: hours,
    };
  } catch (error) {
    return `Validation error: ${(error as Error).message}`;
  }
};

export { getNextWorkingDateSerializer };
