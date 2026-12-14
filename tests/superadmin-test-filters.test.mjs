import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_TEST_FILTERS, hasTestFilters, matchesTestFilters, parseTestFilters, testsPageUrl } from "../src/features/superadmin/utils/test-filters.ts";

const row = { id: "test", name: "Hemoglobina glicosilada", description: "Texto que no se busca", analysisTypeId: 57, status: "PUBLISHED", createdAt: "2026-12-12T04:59:59Z" };
const creation = { email: "laboratorio@example.com", occurredAt: "2026-12-10T12:00:00Z" };

test("audit filters combine name, category, creator and domain status", () => {
  const filters = { ...EMPTY_TEST_FILTERS, query: "HEMOGLOBÍNA", creator: "LABORATORIO@", category: "57", status: "PUBLISHED" };
  assert.equal(matchesTestFilters(row, creation, filters), true);
  for (const change of [{ query: "Texto que no se busca" }, { creator: "otro@" }, { category: "58" }, { status: "DRAFT" }]) {
    assert.equal(matchesTestFilters(row, creation, { ...filters, ...change }), false);
  }
  assert.equal(matchesTestFilters(row, undefined, { ...EMPTY_TEST_FILTERS, creator: "laboratorio" }), false);
  assert.equal(matchesTestFilters(row, { ...creation, email: "SYSTEM" }, { ...EMPTY_TEST_FILTERS, creator: "Sistema" }), true);
});

test("creation dates use inclusive Peru days and fall back to creation audit only when needed", () => {
  const filters = { ...EMPTY_TEST_FILTERS, from: "2026-12-11", to: "2026-12-11" };
  assert.equal(matchesTestFilters(row, creation, filters), true);
  assert.equal(matchesTestFilters({ ...row, createdAt: "2026-12-12T05:00:00Z" }, creation, filters), false);
  assert.equal(matchesTestFilters({ ...row, createdAt: "2026-12-11T04:59:59Z" }, creation, filters), false);
  assert.equal(matchesTestFilters({ ...row, createdAt: null }, creation, { ...EMPTY_TEST_FILTERS, from: "2026-12-10", to: "2026-12-10" }), true);
  assert.equal(matchesTestFilters({ ...row, createdAt: null }, undefined, filters), false);
});

test("audit URLs retain filters when changing pages and reset cleanly", () => {
  const filters = parseTestFilters({ q: " Hemograma ", creator: " lab+1@example.com ", category: "57", status: "DRAFT", from: "2026-12-12", to: "2026-12-01" });
  assert.equal(filters.from, "2026-12-01");
  assert.equal(filters.to, "2026-12-12");
  const url = new URL(testsPageUrl(2, filters), "http://local");
  assert.equal(url.pathname, "/superadmin/pruebas");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("creator"), "lab+1@example.com");
  assert.equal(url.searchParams.get("category"), "57");
  assert.equal(url.searchParams.get("status"), "DRAFT");
  assert.equal(hasTestFilters(filters), true);
  assert.equal(hasTestFilters(EMPTY_TEST_FILTERS), false);
  assert.equal(testsPageUrl(0, EMPTY_TEST_FILTERS), "/superadmin/pruebas");
  assert.deepEqual(parseTestFilters({ status: "Publicada", category: "Hematología", from: "2026-02-30", creator: ["invalid"] }), EMPTY_TEST_FILTERS);
});

test("matches beyond the first page are included before slicing the results", () => {
  const rows = Array.from({ length: 23 }, (_, index) => ({ ...row, name: index < 10 ? "Otra prueba" : "Hemograma" }));
  const matches = rows.filter(item => matchesTestFilters(item, creation, { ...EMPTY_TEST_FILTERS, query: "hemograma" }));
  assert.equal(matches.length, 13);
  assert.equal(matches.slice(0, 10).length, 10);
  assert.equal(matches.slice(10, 20).length, 3);
});
