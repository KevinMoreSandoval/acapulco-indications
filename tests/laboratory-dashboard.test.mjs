import assert from "node:assert/strict";
import { test } from "node:test";
import { analysisId } from "./helpers/analysis-ids.mjs";
import { readLaboratoryMetrics } from "../src/features/laboratory/utils/dashboard-metrics.ts";

const analyses = Array.from({ length: 107 }, (_, i) => ({ id: analysisId(i + 1), status: i % 3 === 0 ? "DRAFT" : "PUBLISHED" }));
const page = (index, rows = analyses) => ({ content: rows.slice(index * 100, (index + 1) * 100), page: index, totalElements: rows.length, totalPages: Math.ceil(rows.length / 100) });

test("counts published and draft tests across every catalog page", async () => {
  const requests = [];
  const metrics = await readLaboratoryMetrics(async index => { requests.push(index); return page(index); });
  assert.deepEqual(metrics, { totalTests: 107, publishedTests: 71, draftTests: 36 });
  assert.deepEqual(requests, [0, 1]);
});

test("preserves valid zero counts and fetches fresh data on each invocation", async () => {
  let rows = [];
  const loadPage = async index => page(index, rows);
  assert.deepEqual(await readLaboratoryMetrics(loadPage), { totalTests: 0, publishedTests: 0, draftTests: 0 });
  rows = [{ id: analysisId(1), status: "PUBLISHED" }];
  assert.deepEqual(await readLaboratoryMetrics(loadPage), { totalTests: 1, publishedTests: 1, draftTests: 0 });
});

test("rejects malformed, duplicate and changing catalog data instead of displaying misleading counts", async () => {
  for (const result of [null, {}, { ...page(0), totalElements: -1 }, { ...page(0), totalPages: 1 },
    { ...page(0), content: [{ id: analysisId(1), status: "UNKNOWN" }] },
    page(0, [{ id: analysisId(1), status: "DRAFT" }, { id: analysisId(1), status: "PUBLISHED" }]),
    page(0, [{ id: 1, status: "PUBLISHED" }])]) {
    await assert.rejects(readLaboratoryMetrics(async () => result));
  }
  await assert.rejects(readLaboratoryMetrics(async index => index === 0 ? page(0) : page(1, analyses.slice(0, 106))));
  await assert.rejects(readLaboratoryMetrics(async index => index === 0 ? page(0) : { ...page(1), content: [...page(1).content.slice(0, -1), analyses[0]] }));
});

test("propagates catalog outages instead of substituting zero", async () => {
  const error = new Error("Service unavailable");
  await assert.rejects(readLaboratoryMetrics(async () => { throw error; }), failure => failure === error);
});
