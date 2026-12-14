import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultImpactPeriod, toCsv, validImpactPeriod } from "../src/features/superadmin/utils/impact-export.ts";

test("impact exports accept ordered periods of at most 366 inclusive days", () => {
  assert.equal(validImpactPeriod({ from: "2026-12-12", to: "2026-12-12" }), true);
  assert.equal(validImpactPeriod({ from: "2024-01-01", to: "2024-12-31" }), true);
  for (const period of [
    { from: "2024-01-01", to: "2025-01-01" },
    { from: "2026-12-12", to: "2026-12-11" },
    { from: "2026-02-30", to: "2026-03-01" },
    { from: "", to: "2026-12-12" },
    { from: "2026-1-1", to: "2026-12-12" },
  ]) assert.equal(validImpactPeriod(period), false);
});

test("the initial 30-day period uses the date in Peru across midnight and year changes", () => {
  assert.deepEqual(defaultImpactPeriod(new Date("2026-12-13T04:59:59Z")), { from: "2026-11-13", to: "2026-12-12" });
  assert.deepEqual(defaultImpactPeriod(new Date("2026-01-01T05:00:00Z")), { from: "2025-12-03", to: "2026-01-01" });
});

test("CSV preserves zeros, accents, delimiters, quotes and multiline values", () => {
  assert.equal(toCsv([["prueba", "visitas", "correo"], ['Hemograma; "área"\nControl', 0, null]]),
    '\uFEFF"prueba";"visitas";"correo"\r\n"Hemograma; ""área""\nControl";"0";""\r\n');
  assert.equal(toCsv([["id", "visitas"]]), '\uFEFF"id";"visitas"\r\n');
});

test("CSV neutralizes spreadsheet formulas in user-controlled strings", () => {
  for (const value of ["=1+1", "+SUM(A1:A2)", "-1+1", "@SUM(A1)", "\t=1+1", " \n=1+1"]) {
    assert.equal(toCsv([[value]]), `\uFEFF"'${value}"\r\n`);
  }
  assert.equal(toCsv([[-1, 0, 2.5, "Hemograma"]]), '\uFEFF"-1";"0";"2.5";"Hemograma"\r\n');
});
