/**
 * Serializer for validating the input data for getting the next working date.
 * @param data - The input data to validate.
 * @returns True if the data is valid, otherwise an error message.
 */
const getNextWorkingDateSerializer = (data: {
  date?: string;
  day?: string | number;
  hours?: string | number;
}): boolean | string => {
  try {
    if (data.date && typeof data.date !== "string") {
      throw new Error("Invalid date");
    }
    if (
      data.day &&
      typeof data.day !== "string" &&
      typeof data.day !== "number"
    ) {
      throw new Error("Invalid day");
    }
    if (
      data.hours &&
      typeof data.hours !== "string" &&
      typeof data.hours !== "number"
    ) {
      throw new Error("Invalid hours");
    }
    return true;
  } catch (error) {
    return `Validation error: ${(error as Error).message}`;
  }
};

export { getNextWorkingDateSerializer };
