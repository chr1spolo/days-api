import { DateTime } from "luxon";
import { calculateNextWorkingDate } from "../src/services/workingDays.services";
import holidaysFixture from "./fixtures/holidays.mock.json";
import { BOGOTA_TZ } from "../src/utils/contants";

jest.mock("../src/utils/working-date", () => {
  const original = jest.requireActual("../src/utils/working-date");
  return {
    ...original,
    getHolidays: jest.fn(async () => {
      // map fixture to DateTime in Bogota
      return (holidaysFixture as string[]).map((d) =>
        DateTime.fromISO(d, { zone: BOGOTA_TZ })
      );
    }),
  };
});

describe("calculateNextWorkingDate (business rules)", () => {
  it("example 1: Friday 17:00 + hours=1 -> Monday 9:00 (Bogota) => UTC 14:00", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 5, hour: 17, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 0, 1);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 8, hour: 9, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 2: Saturday 14:00 + hours=1 -> Monday 9:00 (Bogota)", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 6, hour: 14, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 0, 1);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 8, hour: 9, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 3: Tue 15:00 + days=1 hours=4 -> Thu 10:00 (Bogota)", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 2, hour: 15, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 1, 4);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 4, hour: 10, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 4: Sunday 18:00 + days=1 -> Monday 17:00 (Bogota)", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 7, hour: 18, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 1, 0);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 8, hour: 17, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 5: hours=8 from 8:00 -> same day 17:00", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 3, hour: 8, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 0, 8);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 3, hour: 17, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 6: days=1 from 8:00 -> next day 8:00", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 3, hour: 8, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 1, 0);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 4, hour: 8, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 7: days=1 from 12:30 -> next day 12:00", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 3, hour: 12, minute: 30 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 1, 0);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 4, hour: 12, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 8: hours=3 from 11:30 -> 15:30 same day", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 3, hour: 11, minute: 30 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 0, 3);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 3, hour: 15, minute: 30 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 9: provided date and complex holidays -> 2025-04-21 15:00 (Bogota)", async () => {
    // start date provided as UTC (15:00Z -> 10:00 BOGOTA)
    const startUtc = DateTime.fromISO("2025-04-10T15:00:00.000Z", {
      zone: "utc",
    }).setZone(BOGOTA_TZ);
    const result = await calculateNextWorkingDate(startUtc, 5, 4);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 4, day: 21, hour: 15, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 10: test wrong parameters (negative days)", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 3, hour: 8, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    await expect(calculateNextWorkingDate(start, -1, 0)).rejects.toThrow();
  });

  it("example 11: test wrong parameters (negative hours)", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 3, hour: 8, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    await expect(calculateNextWorkingDate(start, 0, -5)).rejects.toThrow();
  });

  it("example 12: no days or hours to add -> same date returned", async () => {
    const start = DateTime.fromObject(
      { year: 2025, month: 9, day: 3, hour: 8, minute: 0 },
      { zone: BOGOTA_TZ }
    );
    const result = await calculateNextWorkingDate(start, 0, 0);
    expect(result.setZone(BOGOTA_TZ).toISO()).toBe(
      DateTime.fromObject(
        { year: 2025, month: 9, day: 3, hour: 8, minute: 0 },
        { zone: BOGOTA_TZ }
      ).toISO()
    );
  });

  it("example 14: wrong date (invalid)", async () => {
    const start = DateTime.fromISO("invalid-date-string", { zone: BOGOTA_TZ });
    await expect(calculateNextWorkingDate(start, 1, 0)).rejects.toThrow();
  });
});
