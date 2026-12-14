import assert from "node:assert/strict";
import { test } from "node:test";
import { analysisId } from "./helpers/analysis-ids.mjs";
import { analysisPageUrl, isAnalysesPage, parseAnalysisFilters, parseAnalysisPagination, validateAnalysis } from "../src/features/laboratory/utils/analysis.ts";

test("normalizes invalid pagination and fixes the page size at ten", () => {
  assert.deepEqual(parseAnalysisPagination({ page: "2", size: "10" }), { page: 2, size: 10 });
  for (const page of ["-1", "2.5", "Infinity", "9007199254740992", ["1", "2"]]) {
    assert.deepEqual(parseAnalysisPagination({ page, size: "999" }), { page: 0, size: 10 });
  }
  assert.deepEqual(parseAnalysisPagination({}), { page: 0, size: 10 });
  for (const size of ["20", "50", "999"]) {
    assert.deepEqual(parseAnalysisPagination({ page: "1", size }), { page: 1, size: 10 });
  }
  assert.equal(analysisPageUrl({ page: 0 }), "/admin/pruebas");
  assert.equal(analysisPageUrl({ page: 2 }), "/admin/pruebas?page=2");
});

test("normalizes filters and preserves them in pagination links", () => {
  const filters = parseAnalysisFilters({ q: " Hemograma ", category: "2", status: "DRAFT" });
  assert.deepEqual(filters, { query: "Hemograma", category: "2", status: "DRAFT" });
  assert.equal(analysisPageUrl({ page: 1 }, filters), "/admin/pruebas?page=1&q=Hemograma&category=2&status=DRAFT");
  assert.deepEqual(parseAnalysisFilters({ q: ["a", "b"], category: "-1", status: "UNKNOWN" }), { query: "", category: "", status: "" });
  const filtersWithArchiveParameter = parseAnalysisFilters({ archived: "true", q: "Hemograma" });
  assert.deepEqual(filtersWithArchiveParameter, { query: "Hemograma", category: "", status: "" });
  assert.equal(analysisPageUrl({ page: 1 }, filtersWithArchiveParameter), "/admin/pruebas?page=1&q=Hemograma");
  const dates = parseAnalysisFilters({ from: "2026-12-01", to: "2026-12-10" });
  assert.equal(analysisPageUrl({ page: 1 }, dates), "/admin/pruebas?page=1&from=2026-12-01&to=2026-12-10");
  assert.deepEqual(parseAnalysisFilters({ from: "2026-02-30", to: "not-a-date" }), { query: "", category: "", status: "" });
});

test("validates required category, trimmed names and backend field limits", () => {
  assert.deepEqual(validateAnalysis({ sampleTypeIds: [], name: " Hemograma ", description: "", analysisTypeId: "1" }), {});
  assert.ok(validateAnalysis({ sampleTypeIds: [], name: "   ", description: "", analysisTypeId: "1" }).name);
  assert.ok(validateAnalysis({ sampleTypeIds: [], name: "x".repeat(256), description: "", analysisTypeId: "1" }).name);
  assert.ok(validateAnalysis({ sampleTypeIds: [], name: "Prueba", description: "x".repeat(256), analysisTypeId: "1" }).description);
  for (const analysisTypeId of ["", "0", "-1", "1.5", "abc", "9007199254740992"]) {
    assert.ok(validateAnalysis({ sampleTypeIds: [], name: "Prueba", description: "", analysisTypeId }).analysisTypeId);
  }
});

test("accepts empty, last and out of range pages while rejecting inconsistent API data", () => {
  const row = { id: analysisId(1), name: "Hemograma", description: null, analysisTypeId: 1, status: "DRAFT" };
  const page = { content: [row], page: 0, size: 20, totalElements: 1, totalPages: 1 };
  assert.equal(isAnalysesPage(page, { page: 0, size: 20 }), true);
  assert.equal(isAnalysesPage({ ...page, content: [], totalElements: 0, totalPages: 0 }, { page: 0, size: 20 }), true);
  assert.equal(isAnalysesPage({ ...page, page: 1, content: [] }, { page: 1, size: 20 }), true);
  for (const invalid of [null, {}, { ...page, totalElements: -1 }, { ...page, totalPages: 2 }, { ...page, size: 10 },
    { ...page, content: [{ ...row, status: "UNKNOWN" }] }, { ...page, content: [], totalElements: 1 },
    { ...page, content: [row, row], totalElements: 2 },
    ...[1, "1", "invalid", null].map(id => ({ ...page, content: [{ ...row, id }] }))]) {
    assert.equal(isAnalysesPage(invalid, { page: 0, size: 20 }), false);
  }
});

test("validates sample IDs and allows clearing all sample associations", () => {
  const values = { name: "Hemograma", description: "", analysisTypeId: "1" };
  assert.deepEqual(validateAnalysis({ ...values, sampleTypeIds: [] }), {});
  assert.deepEqual(validateAnalysis({ ...values, sampleTypeIds: [41, 57] }), {});
  for (const sampleTypeIds of [undefined, null, "Suero", ["41"], [0], [-1], [1.5], [NaN], [Number.MAX_SAFE_INTEGER + 1], [41, 41], Array.from({ length: 51 }, (_, i) => i + 1)]) {
    assert.ok(validateAnalysis({ ...values, sampleTypeIds }).sampleTypeIds);
  }
});
