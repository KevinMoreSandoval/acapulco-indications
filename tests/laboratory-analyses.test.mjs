import assert from "node:assert/strict";
import { test } from "node:test";
import { analysisPageUrl, isAnalysesPage, parseAnalysisPagination, validateAnalysis } from "../src/features/laboratory/utils/analysis.ts";

test("normalizes invalid pagination and preserves supported page sizes", () => {
  assert.deepEqual(parseAnalysisPagination({ page: "2", size: "10" }), { page: 2, size: 10 });
  for (const page of ["-1", "2.5", "Infinity", "9007199254740992", ["1", "2"]]) {
    assert.deepEqual(parseAnalysisPagination({ page, size: "999" }), { page: 0, size: 10 });
  }
  assert.deepEqual(parseAnalysisPagination({}), { page: 0, size: 10 });
  assert.equal(analysisPageUrl({ page: 0, size: 10 }), "/admin/pruebas");
  assert.equal(analysisPageUrl({ page: 0, size: 20 }), "/admin/pruebas?size=20");
  assert.equal(analysisPageUrl({ page: 2, size: 50 }), "/admin/pruebas?page=2&size=50");
});

test("validates required category, trimmed names and backend field limits", () => {
  assert.deepEqual(validateAnalysis({ name: " Hemograma ", description: "", analysisTypeId: "1" }), {});
  assert.ok(validateAnalysis({ name: "   ", description: "", analysisTypeId: "1" }).name);
  assert.ok(validateAnalysis({ name: "x".repeat(256), description: "", analysisTypeId: "1" }).name);
  assert.ok(validateAnalysis({ name: "Prueba", description: "x".repeat(256), analysisTypeId: "1" }).description);
  for (const analysisTypeId of ["", "0", "-1", "1.5", "abc", "9007199254740992"]) {
    assert.ok(validateAnalysis({ name: "Prueba", description: "", analysisTypeId }).analysisTypeId);
  }
});

test("accepts empty, last and out of range pages while rejecting inconsistent API data", () => {
  const row = { id: 1, name: "Hemograma", description: null, analysisTypeId: 1, status: "DRAFT" };
  const page = { content: [row], page: 0, size: 20, totalElements: 1, totalPages: 1 };
  assert.equal(isAnalysesPage(page, { page: 0, size: 20 }), true);
  assert.equal(isAnalysesPage({ ...page, content: [], totalElements: 0, totalPages: 0 }, { page: 0, size: 20 }), true);
  assert.equal(isAnalysesPage({ ...page, page: 1, content: [] }, { page: 1, size: 20 }), true);
  for (const invalid of [null, {}, { ...page, totalElements: -1 }, { ...page, totalPages: 2 }, { ...page, size: 10 },
    { ...page, content: [{ ...row, status: "UNKNOWN" }] }, { ...page, content: [], totalElements: 1 },
    { ...page, content: [row, row], totalElements: 2 }]) {
    assert.equal(isAnalysesPage(invalid, { page: 0, size: 20 }), false);
  }
});
