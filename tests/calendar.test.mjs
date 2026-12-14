import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarDays, shiftDay, shiftMonth } from "../src/shared/components/date-picker/calendar.ts";

test("calendar starts on Monday and includes adjacent days", () => {
  const december = calendarDays("2026-12-01");
  assert.equal(december.length, 35);
  assert.equal(december[0], "2026-11-30");
  assert.equal(december.at(-1), "2027-01-03");
});

test("date navigation handles leap years and clamps month changes", () => {
  assert.equal(shiftDay("2024-02-28", 1), "2024-02-29");
  assert.equal(shiftMonth("2024-01-31", 1), "2024-02-29");
  assert.equal(shiftMonth("2026-01-31", 1), "2026-02-28");
  assert.equal(shiftMonth("2026-12-11", 1), "2027-01-11");
  assert.equal(shiftMonth("2026-01-11", -1), "2025-12-11");
});
