import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { test } from "node:test";
import { analysisId } from "./helpers/analysis-ids.mjs";
import { openBrowser, waitFor } from "./helpers/browser.mjs";

// Uses only an isolated backend; no real credentials or catalog writes.
// Run `npm run build` before this test.
test("laboratory tests use real pagination and permission-checked creation", async t => {
  let role = "ADMIN";
  let permissions = ["CATALOG_CREATE", "CATALOG_READ_DRAFTS", "CATALOG_UPDATE"];
  let unavailable = false;
  let malformed = false;
  let categoryMissing = false;
  let writes = 0;
  let analysisUpdates = 0;
  let analysisDeletions = 0;
  let rows = Array.from({ length: 23 }, (_, i) => ({ id: analysisId(i + 1), name: `Prueba ${String(i + 1).padStart(3, "0")}`, description: i ? "Descripción de prueba" : "<script>alert(1)</script>", analysisTypeId: i % 2 ? 2 : 1, status: i % 2 ? "DRAFT" : "PUBLISHED" }));
  rows[0].sampleTypeIds = [41];
  rows[0].createdAt = "2026-12-10T02:30:00Z";
  const sectionFields = { conditions: "condition", indications: "indication", interpretations: "interpretation" };
  const content = Object.fromEntries(Object.keys(sectionFields).map(key => [key, []]));
  const allPermissions = ["CATALOG_CREATE", "CATALOG_READ_DRAFTS", "CATALOG_UPDATE", "CATALOG_DELETE", "CATALOG_PUBLISH"];
  let contentWrites = 0;
  const backend = createServer(async (request, response) => {
    response.setHeader("Content-Type", "application/json");
    const url = new URL(request.url, "http://backend");
    if (request.headers.authorization !== "Bearer laboratory-test-session") { response.writeHead(401).end("{}"); return; }
    if (url.pathname === "/api/v1/auth/me") {
      response.end(JSON.stringify({ email: "lab@example.com", firstName: "Laboratorio", roles: [role], permissions })); return;
    }
    if (url.pathname === "/api/v1/sample-types") {
      const page = Number(url.searchParams.get("page"));
      const samples = [{ id: 41, name: "Sangre total" }, { id: 57, name: "Suero" }, { id: 68, name: "Plasma" }, { id: 74, name: "Orina" }, { id: 83, name: "Heces" }, { id: 96, name: "Saliva" }, { id: 105, name: "Esputo" }, { id: 126, name: "Hisopado" }];
      response.end(JSON.stringify({ content: samples.slice(page * 4, (page + 1) * 4).map(sample => ({ ...sample, description: null })), page, totalPages: 2 })); return;
    }
    if (url.pathname === "/api/v1/analysis-types") {
      response.end(JSON.stringify({ content: [
        { id: 1, code: "HEMATOLOGY", name: "Hematología", description: null },
        { id: 2, code: "BIOCHEMISTRY", name: "Bioquímica", description: null },
        { id: 3, code: "COAGULATION", name: "Coagulación", description: null },
        { id: 4, code: "IMMUNOLOGY_SEROLOGY", name: "Inmunología y serología", description: null },
        { id: 5, code: "MICROBIOLOGY", name: "Microbiología", description: null },
        { id: 6, code: "PARASITOLOGY", name: "Parasitología", description: null },
        { id: 7, code: "URINALYSIS", name: "Uroanálisis", description: null },
      ], page: 0, totalPages: 1 })); return;
    }
    const detail = url.pathname.match(/^\/api\/v1\/laboratory-analyses\/([0-9a-f-]{36})(?:\/(conditions|indications|interpretations|publication|restoration)(?:\/(\d+))?)?$/);
    if (detail) {
      const [, id, section, itemId] = detail;
      const analysis = rows.find(row => row.id === id);
      if (!analysis) { response.writeHead(404).end("{}"); return; }
      if (unavailable) { response.writeHead(503).end("{}"); return; }
      if (request.method === "GET") {
        response.end(JSON.stringify(section ? { content: content[section].filter(item => item.laboratoryAnalysisId === analysis.id), page: 0, totalPages: content[section].length ? 1 : 0 } : analysis)); return;
      }
      const permission = section === "publication" ? "CATALOG_PUBLISH" : section === "restoration" || request.method === "DELETE" ? "CATALOG_DELETE" : request.method === "PUT" ? "CATALOG_UPDATE" : "CATALOG_CREATE";
      if (!permissions.includes(permission)) { response.writeHead(403).end("{}"); return; }
      let body = ""; for await (const chunk of request) body += chunk;
      const values = body ? JSON.parse(body) : {};
      if (request.method === "PUT" && !section) {
        assert.deepEqual(Object.keys(values).sort(), ["analysisTypeId", "description", "name", "sampleTypeIds"]);
        assert.ok(Array.isArray(values.sampleTypeIds) && values.sampleTypeIds.every(id => typeof id === "number" && [41, 57].includes(id)));
        Object.assign(analysis, values);
        analysisUpdates++;
        response.end(JSON.stringify(analysis)); return;
      }
      if (request.method === "DELETE" && !section) {
        analysis.archivedAt = new Date().toISOString();
        analysisDeletions++;
        response.writeHead(204).end(); return;
      }
      if (section === "restoration") {
        analysis.archivedAt = null;
        analysis.status = "DRAFT";
        response.end(JSON.stringify(analysis)); return;
      }
      if (section === "publication") { analysis.status = values.status; response.end(JSON.stringify(analysis)); return; }
      const items = content[section];
      const index = items.findIndex(item => item.id === Number(itemId) && item.laboratoryAnalysisId === analysis.id);
      if (itemId && index < 0) { response.writeHead(404).end("{}"); return; }
      if (!itemId) assert.equal(values.displayOrder, Math.max(-1, ...items.map(item => item.displayOrder)) + 1);
      contentWrites++;
      if (request.method === "DELETE") { items.splice(index, 1); response.writeHead(204).end(); return; }
      assert.deepEqual(Object.keys(values).sort(), ["displayOrder", sectionFields[section]].sort());
      const item = { ...values, id: itemId ? Number(itemId) : Math.max(0, ...items.map(item => item.id)) + 1, laboratoryAnalysisId: analysis.id };
      if (itemId) items[index] = item; else items.push(item);
      response.writeHead(itemId ? 200 : 201).end(JSON.stringify(item)); return;
    }
    if (url.pathname !== "/api/v1/laboratory-analyses") { response.writeHead(404).end("{}"); return; }
    if (unavailable) { response.writeHead(503).end("{}"); return; }
    if (request.method === "GET") {
      if (malformed) { response.end(JSON.stringify({ content: [], totalElements: 999 })); return; }
      const page = Number(url.searchParams.get("page")), size = Number(url.searchParams.get("size"));
      const matchingRows = rows.filter(row => Boolean(row.archivedAt) === (url.searchParams.get("archived") === "true"));
      response.end(JSON.stringify({ content: matchingRows.slice(page * size, (page + 1) * size), page, size, totalElements: matchingRows.length, totalPages: Math.ceil(matchingRows.length / size) })); return;
    }
    let body = "";
    for await (const chunk of request) body += chunk;
    const values = JSON.parse(body);
    if (categoryMissing) { response.writeHead(404).end("{}"); return; }
    writes++;
    assert.deepEqual(Object.keys(values).sort(), ["analysisTypeId", "description", "name", "sampleTypeIds"]);
        assert.ok(Array.isArray(values.sampleTypeIds) && values.sampleTypeIds.every(id => typeof id === "number" && [41, 57].includes(id)));
    assert.equal(values.analysisTypeId, 1);
    const created = { ...values, id: analysisId(rows.length + 1), status: "DRAFT" };
    rows.push(created);
    response.writeHead(201).end(JSON.stringify(created));
  });
  await new Promise(resolve => backend.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => { backend.closeAllConnections(); backend.close(resolve); }));
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, "127.0.0.1", resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NODE_ENV: "production", BACKEND_API_URL: `http://127.0.0.1:${backend.address().port}/api/v1` },
    stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  let output = "";
  next.stdout.on("data", chunk => { output += chunk; });
  next.stderr.on("data", chunk => { output += chunk; });
  t.after(() => next.kill());
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { if ((await fetch(`${origin}/login`)).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(ready, output);
  const headers = { Cookie: "acapulco_session=laboratory-test-session" };
  const get = path => fetch(`${origin}${path}`, { headers, redirect: "manual" });
  const manifest = JSON.parse(await readFile(`${process.env.NEXT_BUILD_DIR ?? ".next"}/server/server-reference-manifest.json`, "utf8"));
  const actionId = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === "createLaboratoryAnalysis")[0];
  const updateActionId = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === "updateLaboratoryAnalysis")[0];
  const deleteActionId = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === "deleteLaboratoryAnalysis")[0];
  const create = (values, cookie = headers.Cookie) => fetch(`${origin}/admin/pruebas`, {
    method: "POST", headers: { "Next-Action": actionId, "Content-Type": "application/json", Origin: origin, Cookie: cookie }, body: JSON.stringify([values]),
  });
  const update = (id, values, cookie = headers.Cookie) => fetch(`${origin}/admin/pruebas`, {
    method: "POST", headers: { "Next-Action": updateActionId, "Content-Type": "application/json", Origin: origin, Cookie: cookie }, body: JSON.stringify([id, values]),
  });
  const remove = (id, cookie = headers.Cookie) => fetch(`${origin}/admin/pruebas`, {
    method: "POST", headers: { "Next-Action": deleteActionId, "Content-Type": "application/json", Origin: origin, Cookie: cookie }, body: JSON.stringify([id]),
  });
  const values = { name: " Nueva prueba ", description: "", analysisTypeId: "1", sampleTypeIds: [] };

  await t.test("renders ten rows without a size selector and fetches the next page from the API", async () => {
    const html = await (await get("/admin/pruebas?size=20")).text();
    assert.match(html, /Crear prueba/);
    assert.match(html, /Prueba 001/); assert.match(html, /Prueba 010/); assert.doesNotMatch(html, /Prueba 011/);
    assert.doesNotMatch(html, /Filas por página/);
    assert.match(html, /Fecha de creación/); assert.match(html, /Acciones/);
    assert.match(html, /<time dateTime="2026-12-10T02:30:00Z">9 dic\. 2026<\/time>/);
    assert.match(html, /No disponible/); assert.match(html, /Editar Prueba 001/);
    assert.ok(html.includes(`href="/admin/pruebas/${analysisId(1)}"`));
    assert.match(html, /Hematología/); assert.match(html, /Bioquímica/); assert.match(html, /Publicada/); assert.match(html, /Borrador/);
    assert.match(html, /Mostrando <!-- -->1<!-- -->–<!-- -->10<!-- --> de <!-- -->23/);
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.doesNotMatch(html, /laboratory-test-session/);
    const second = await (await get("/admin/pruebas?page=1&size=20")).text();
    assert.match(second, /Prueba 011/); assert.match(second, /Prueba 020/); assert.doesNotMatch(second, /Prueba 021/); assert.doesNotMatch(second, /Prueba 001/);
    const small = await (await get("/admin/pruebas")).text();
    assert.match(small, /Prueba 010/); assert.doesNotMatch(small, /Prueba 011/);
    const invalid = await (await get("/admin/pruebas?page=-1&size=999")).text();
    assert.match(invalid, /Prueba 010/);
    const outOfRange = await get("/admin/pruebas?page=999");
    const redirect = outOfRange.headers.get("location") || await outOfRange.text();
    assert.match(redirect, /\/admin\/pruebas\?page=2/);
  });

  await t.test("searches the full catalog and preserves category and status across pages", async () => {
    const html = await (await get("/admin/pruebas?q=Prueba%20023")).text();
    assert.match(html, /Prueba 023/); assert.doesNotMatch(html, /Prueba 001/);
    assert.match(html, /Mostrando <!-- -->1<!-- -->–<!-- -->1<!-- --> de <!-- -->1/);
    const filtered = await (await get("/admin/pruebas?category=1&status=PUBLISHED&page=1")).text();
    assert.match(filtered, /Prueba 023/); assert.doesNotMatch(filtered, /Prueba 002/);
    assert.match(await (await get("/admin/pruebas?q=sin-coincidencias")).text(), /No se encontraron pruebas/);
    const dated = await (await get("/admin/pruebas?from=2026-12-09&to=2026-12-09")).text();
    assert.match(dated, /Prueba 001/); assert.doesNotMatch(dated, /Prueba 002/);
    assert.match(await (await get("/admin/pruebas?from=2026-12-10")).text(), /No se encontraron pruebas/);
  });

  await t.test("validates mutations and rejects missing permissions, another role and expired sessions", async () => {
    assert.match(await (await create({ ...values, name: " " })).text(), /Revisa el nombre/);
    assert.match(await (await create({ ...values, analysisTypeId: "0" })).text(), /Revisa el nombre/);
    assert.match(await (await update(analysisId(1), { ...values, name: " " })).text(), /Revisa el nombre/);
    assert.match(await (await create({ ...values, sampleTypeIds: ["Suero"] })).text(), /Revisa el nombre/);
    assert.match(await (await update(analysisId(1), { ...values, sampleTypeIds: [0] })).text(), /Revisa el nombre/);
    permissions = [];
    assert.match(await (await create(values)).text(), /No tienes permiso/);
    assert.match(await (await update(analysisId(1), values)).text(), /No tienes permiso/);
    assert.match(await (await remove(analysisId(1))).text(), /No tienes permiso/);
    permissions = ["CATALOG_CREATE", "CATALOG_READ_DRAFTS"];
    role = "OTHER";
    assert.match(await (await create(values)).text(), /No tienes permiso/);
    role = "ADMIN";
    assert.match(await (await create(values, "")).text(), /Tu sesión venció/);
    assert.equal(writes, 0);
  });

  await t.test("creates a draft, refreshes the table and reports missing categories and outages", async () => {
    categoryMissing = true;
    assert.match(await (await create(values)).text(), /categoría y los tipos de muestra seleccionados deben existir/);
    categoryMissing = false;
    unavailable = true;
    assert.match(await (await create(values)).text(), /No se pudo crear/);
    unavailable = false;
    const created = await create(values);
    assert.match(await created.text(), /"success":true/);
    assert.equal(writes, 1);
    assert.equal(rows.at(-1).name, "Nueva prueba");
    assert.equal(rows.at(-1).description, null);
    assert.equal(rows.at(-1).status, "DRAFT");
    assert.match(await (await get("/admin/pruebas?page=2")).text(), /Nueva prueba/);
  });

  await t.test("checks detail access, server-side content validation and mutation permissions", async () => {
    const html = await (await get(`/admin/pruebas/${analysisId(1)}`)).text();
    assert.match(html, /managed-analysis-title/); assert.match(html, /Sin condiciones/);
    assert.match(html, /tab-interpretations/); assert.doesNotMatch(html, /Cambiar estado/);
    assert.doesNotMatch(html, /Prueba #1|Creada el|<script>alert\(1\)<\/script>/);
    assert.match(await (await get(`/admin/pruebas/${analysisId(99999)}`)).text(), /Prueba no disponible/);
    assert.match(await (await get("/admin/pruebas/invalid")).text(), /Prueba no disponible/);
    const call = async (name, args, cookie = headers.Cookie) => {
      const id = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name)?.[0];
      assert.ok(id, `server action ${name}`);
      return (await fetch(`${origin}/admin/pruebas/${analysisId(1)}`, { method: "POST", headers: { "Next-Action": id, "Content-Type": "application/json", Origin: origin, Cookie: cookie }, body: JSON.stringify(args) })).text();
    };
    const input = { analysisId: analysisId(1), section: "conditions", text: "Texto de prueba", displayOrder: 0 };
    assert.match(await call("saveAnalysisContent", [{ ...input, text: " " }]), /contenido/);
    assert.match(await call("saveAnalysisContent", [{ ...input, text: "x".repeat(158) }]), /157 caracteres/);
    assert.match(await call("saveAnalysisContent", [{ ...input, section: "..\/users" }]), /Contenido inválido/);
    assert.match(await call("saveAnalysisContent", [{ ...input, displayOrder: -1 }]), /orden del contenido/);
    assert.match(await call("saveAnalysisContent", [{ ...input, displayOrder: 2147483648 }]), /orden del contenido/);
    permissions = [];
    assert.match(await call("saveAnalysisContent", [input]), /No tienes permiso/);
    assert.match(await call("deleteAnalysisContent", [analysisId(1), "conditions", 1]), /No tienes permiso/);
    assert.match(await call("changeAnalysisPublication", [analysisId(1), "PUBLISHED"]), /No tienes permiso/);
    permissions = allPermissions;
    role = "OTHER";
    assert.match(await call("saveAnalysisContent", [input]), /No tienes permiso/);
    role = "ADMIN";
    assert.match(await call("saveAnalysisContent", [input], ""), /Tu sesión venció/);
    unavailable = true;
    assert.match(await call("saveAnalysisContent", [input]), /El servicio no está disponible/);
    unavailable = false;
    assert.match(await call("deleteAnalysisContent", [analysisId(1), "conditions", 99999]), /ya no existe/);
    assert.equal(contentWrites, 0);
  });

  await t.test("browser navigates to the test, manages independent sections and creates tests", { timeout: 90000 }, async browserTest => {
    permissions = allPermissions;
    const browser = await openBrowser(browserTest);
    if (!browser) return;
    const { command, evaluate } = browser;
    await command("Network.setCookie", { name: "acapulco_session", value: "laboratory-test-session", url: origin });
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await command("Page.navigate", { url: `${origin}/admin/pruebas` });
    await waitFor(() => evaluate('document.querySelector("table tbody")?.textContent.includes("Prueba 001")'), "tests table");
    await waitFor(() => evaluate(`(() => { const button = document.querySelector('button[aria-label="Página siguiente"]'); return button && Object.keys(button).some(key => key.startsWith("__reactProps")); })()`), "interactive pagination");
    const openFilters = async () => {
      await evaluate('Array.from(document.querySelectorAll("button")).find(button => button.textContent.trim() === "Filtros").click()');
      await waitFor(() => evaluate('!!document.querySelector("dialog[open] #filter-name")'), "filters drawer");
    };
    const setFilter = async (selector, value, select = false) => {
      await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
      if (select) {
        await waitFor(() => evaluate('!!document.querySelector("dialog[open] [role=listbox]")'), "custom select options");
        const text = { "1": "Hematología", PUBLISHED: "Publicada" }[value];
        await evaluate(`Array.from(document.querySelectorAll('dialog[open] [role=option]')).find(option => option.textContent.trim() === ${JSON.stringify(text)}).click()`);
        await waitFor(() => evaluate('!document.querySelector("[role=listbox]")'), "select value chosen");
      } else {
        await waitFor(() => evaluate('!!document.querySelector("[popover]:popover-open")'), "calendar opened");
        for (let i = 0; i < 120; i++) {
          if (await evaluate(`!!document.querySelector('[popover]:popover-open [data-date="${value}"]')`)) break;
          const first = await evaluate('document.querySelector("[popover]:popover-open [data-date]").dataset.date');
          await evaluate(`document.querySelector('[popover]:popover-open button[aria-label="Mes ${value < first ? "anterior" : "siguiente"}"]').click()`);
        }
        await evaluate(`document.querySelector('[popover]:popover-open [data-date="${value}"]').click()`);
        await waitFor(() => evaluate('!document.querySelector("[popover]:popover-open")'), "calendar date selected");
      }
    };
    await openFilters();
    await writeFile(".next/analysis-filters.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await setFilter("#filter-category", "1", true);
    assert.equal(await evaluate('location.search'), "");
    await evaluate(`document.querySelector('button[aria-label="Cerrar filtros"]').click()`);
    await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "discard unapplied filters");
    await openFilters();
    assert.equal(await evaluate('document.querySelector("#filter-category").textContent'), "Todas las categorías");
    await setFilter("#filter-category", "1", true);
    await setFilter("#filter-status", "PUBLISHED", true);
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('location.search.includes("category=1") && document.querySelector("table tbody")?.textContent.includes("Prueba 001") && !document.querySelector("dialog[open]")'), "applied filters");
    await evaluate(`document.querySelector('button[aria-label="Página siguiente"]').click()`);
    await waitFor(() => evaluate('location.search.includes("page=1") && location.search.includes("category=1") && document.querySelector("table tbody")?.textContent.includes("Prueba 023")'), "filtered pagination");
    await openFilters();
    assert.equal(await evaluate('document.querySelector("#filter-status").textContent'), "Publicada");
    await setFilter("#filter-from", "2026-12-09");
    assert.match(await evaluate('document.querySelector("#filter-from").textContent'), /9 de diciembre de 2026/);
    await evaluate('document.querySelector("#filter-from").click()');
    await waitFor(() => evaluate('!!document.querySelector("[popover]:popover-open")'), "selected date calendar");
    await writeFile(".next/analysis-calendar.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await evaluate(`document.querySelector('[popover]:popover-open [data-date="2026-12-09"]').dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))`);
    await waitFor(() => evaluate('document.activeElement?.dataset.date === "2026-12-10"'), "calendar keyboard navigation");
    await evaluate(`document.querySelector('[popover]:popover-open [data-date="2026-12-09"]').click()`);
    await setFilter("#filter-to", "2026-12-09");
    await evaluate('document.querySelector("#filter-to").click()');
    await waitFor(() => evaluate('!!document.querySelector("[popover]:popover-open")'), "range calendar");
    assert.equal(await evaluate('document.querySelector(\'[popover]:popover-open [data-date="2026-12-08"]\').disabled'), true);
    await evaluate(`document.querySelector('[popover]:popover-open [data-date="2026-12-09"]').click()`);
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('location.search.includes("from=2026-12-09") && !location.search.includes("page=") && document.querySelector("table tbody")?.textContent.includes("Prueba 001")'), "creation date filter and page reset");
    await openFilters();
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
    assert.equal(await evaluate('innerWidth'), 390);
    assert.equal(await evaluate('document.querySelector("dialog[open]").getBoundingClientRect().width <= innerWidth'), true);
    await writeFile(".next/analysis-filters-mobile.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await evaluate('document.querySelector("#filter-from").click()');
    await waitFor(() => evaluate('!!document.querySelector("[popover]:popover-open")'), "mobile calendar");
    assert.equal(await evaluate('document.querySelector("[popover]:popover-open").getBoundingClientRect().right <= innerWidth'), true);
    await writeFile(".next/analysis-calendar-mobile.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await evaluate(`document.querySelector('[popover]:popover-open [data-date="2026-12-09"]').click()`);
    await evaluate('Array.from(document.querySelectorAll("dialog[open] button")).find(button => button.textContent.includes("Limpiar filtros")).click()');
    await waitFor(() => evaluate('location.search === "" && !document.querySelector("dialog[open]") && document.querySelector("table tbody")?.textContent.includes("Prueba 001")'), "cleared filters");
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await writeFile(".next/analyses-list.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await evaluate(`document.querySelector('button[aria-label="Editar Prueba 001"]').click()`);
    await waitFor(() => evaluate('!!document.querySelector("dialog[open] #analysis-name")'), "edit modal");
    assert.equal(await evaluate(`document.querySelector('dialog[open] input[name="sampleTypeIds"][value="41"]').checked`), true);
    assert.equal(await evaluate(`document.querySelectorAll('dialog[open] input[name="sampleTypeIds"]').length`), 8);
    await evaluate(`document.querySelector('dialog[open] input[name="sampleTypeIds"][value="41"]').click()`);
    await evaluate(`document.querySelector('dialog[open] input[name="sampleTypeIds"][value="57"]').click()`);
    assert.equal(await evaluate('document.querySelector("#analysis-name").value'), "Prueba 001");
    assert.equal(await evaluate('document.querySelector("#analysis-category").textContent'), "Hematología");
    await evaluate(`(() => {
      const input = document.querySelector("#analysis-description");
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(input, "Descripción actualizada");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      document.querySelector("dialog[open] form").requestSubmit();
    })()`);
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("actualizaron los datos")'), "analysis updated");
    assert.equal(analysisUpdates, 1);
    assert.equal(rows[0].description, "Descripción actualizada");
    assert.deepEqual(rows[0].sampleTypeIds, [57]);
    await evaluate('Array.from(document.querySelectorAll("dialog[open] button")).find(button => button.textContent === "Cerrar").click()');
    await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "close edit modal");
    await evaluate(`document.querySelector('a[href="/admin/pruebas/${analysisId(1)}"]').click()`);
    await waitFor(() => evaluate(`location.pathname === "/admin/pruebas/${analysisId(1)}" && !!document.querySelector("[role=tablist]")`), "dedicated test screen");
    assert.equal(await evaluate('document.querySelector("#managed-analysis-title").textContent'), "Prueba 001");
    assert.equal(await evaluate('document.querySelectorAll("[role=tab]").length'), 3);
    assert.equal(await evaluate('!!document.querySelector("[data-toast-notice]")'), false);
    assert.equal(await evaluate('document.body.innerText.includes("Descripción actualizada")'), false);
    assert.equal(await evaluate('document.body.innerText.includes("Prueba #1")'), false);
    assert.equal(await evaluate('!!document.querySelector("script")?.textContent.includes("alert(1)")'), false);
    const fillContent = async text => {
      await evaluate(`(() => { const input = document.querySelector("#content-text"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(input, ${JSON.stringify(text)}); input.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    };
    const closeModal = async () => {
      await evaluate(`document.querySelector('dialog button[aria-label="Cerrar ventana"]').click()`);
      await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "explicit close");
    };
    for (const key of Object.keys(sectionFields)) {
      await evaluate(`document.querySelector("#tab-${key}").click()`);
      await waitFor(() => evaluate(`!!document.querySelector("#panel-${key}")`), `${key} tab`);
      await evaluate(`document.querySelector('#panel-${key} button').click()`);
      await waitFor(() => evaluate('!!document.querySelector("#content-text")'), "content editor");
      assert.equal(await evaluate('!!document.querySelector("#content-order")'), false);
      assert.equal(await evaluate('document.querySelector("#content-text").maxLength'), 157);
      assert.equal(await evaluate('document.querySelector(\'dialog[open] button[type="submit"]\').disabled'), true);
      await fillContent(`Contenido de ${key}`);
      await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
      await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("se agregó correctamente")'), "content saved");
      await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "content editor closed");
      await waitFor(() => evaluate(`document.querySelector('#panel-${key} tbody')?.textContent.includes("Contenido de ${key}")`), "saved content rendered");
      assert.equal(content[key][0][sectionFields[key]], `Contenido de ${key}`);
    }
    assert.equal(contentWrites, 3);
    await writeFile(".next/analysis-detail.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await evaluate('document.querySelector("#tab-conditions").click()');
    await evaluate(`document.querySelector('#panel-conditions button').click()`);
    await waitFor(() => evaluate('!!document.querySelector("#content-text")'), "second condition editor");
    await fillContent("Segunda condición");
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("se agregó correctamente")'), "second condition saved");
    await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "second condition editor closed");
    await waitFor(() => evaluate('!!document.querySelector(\'button[aria-label^="Reordenar condición de orden 2"]\')'), "second condition rendered");
    assert.equal(content.conditions[1].displayOrder, 1);
    await evaluate(`(() => {
      const source = document.querySelector('button[aria-label^="Reordenar condición de orden 2"]');
      window.analysisDragTransfer = new DataTransfer();
      source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: window.analysisDragTransfer }));
    })()`);
    await evaluate(`(() => {
      const target = document.querySelector("#panel-conditions tbody tr");
      target.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: window.analysisDragTransfer }));
      target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: window.analysisDragTransfer }));
    })()`);
    await waitFor(() => content.conditions[1].displayOrder === 0 && content.conditions[0].displayOrder === 1, "drag-and-drop order saved");
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("nueva posición")'), "reorder toast");
    await waitFor(() => evaluate('document.querySelector("#panel-conditions tbody tr")?.textContent.includes("Segunda condición")'), "reordered row rendered");
    assert.equal(contentWrites, 6);
    await evaluate(`document.querySelector('button[aria-label="Editar condición de orden 1"]').click()`);
    await waitFor(() => evaluate('!!document.querySelector("#content-text")'), "edit content");
    await fillContent("Condición actualizada");
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("se actualizó correctamente")'), "content updated");
    await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "edit content closed");
    await waitFor(() => evaluate('document.querySelector("#panel-conditions tbody")?.textContent.includes("Condición actualizada")'), "updated content rendered");
    await evaluate(`document.querySelector('button[aria-label="Eliminar condición de orden 1"]').click()`);
    await waitFor(() => evaluate('!!document.querySelector("dialog[open]")'), "delete confirmation");
    assert.equal(content.conditions.length, 2);
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("se eliminó")'), "content deleted");
    await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "delete content closed");
    await waitFor(() => content.conditions.length === 1, "condition removed");
    await waitFor(() => evaluate('document.querySelector("#panel-conditions tbody")?.textContent.includes("Contenido de conditions")'), "remaining condition rendered");
    assert.equal(content.conditions.length, 1); assert.equal(contentWrites, 8);
    await evaluate('Array.from(document.querySelectorAll("button")).find(button => button.textContent.includes("Cambiar estado")).click()');
    await waitFor(() => evaluate('!!document.querySelector("dialog[open]")'), "publication dialog");
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("estado de la prueba se actualizó")'), "publication changed");
    await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "publication dialog closed");
    assert.equal(rows[0].status, "DRAFT");
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    await writeFile(".next/analysis-detail-mobile.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await evaluate(`document.querySelector('a[aria-label="Volver a las pruebas"]').click()`);
    await waitFor(() => evaluate('location.pathname === "/admin/pruebas" && !!document.querySelector("table tbody")'), "back to catalog");
    assert.equal(await evaluate('!!document.querySelector(\'a[href*="archived="]\')'), false);
    await evaluate(`document.querySelector('button[aria-label="Eliminar Prueba 001"]').click()`);
    await waitFor(() => evaluate('document.querySelector("dialog[open]")?.textContent.includes("Se eliminará «Prueba 001»")'), "delete confirmation");
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("se eliminó correctamente")'), "logical deletion with content");
    assert.equal(analysisDeletions, 1);
    assert.equal(content.conditions.length, 1);
    assert.equal(content.indications.length, 1);
    assert.equal(content.interpretations.length, 1);
    assert.equal(await evaluate('document.querySelector(\'dialog[open] button[type="submit"]\').disabled'), true);
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), true);
    assert.equal(await evaluate('document.querySelector("dialog[open]").innerText.includes("Archivadas")'), false);
    await closeModal();
    assert.ok(rows[0].archivedAt);
    await waitFor(() => evaluate('!document.querySelector("table tbody")?.textContent.includes("Prueba 001")'), "deleted row hidden");
    await command("Page.navigate", { url: `${origin}/admin/pruebas?archived=true` });
    await waitFor(() => evaluate('location.pathname === "/admin/pruebas" && location.search === "" && document.querySelector("table tbody")?.textContent.includes("Prueba 002")'), "former archived URL redirects to normal catalog");
    assert.match(await (await get(`/admin/pruebas/${analysisId(1)}`)).text(), /Prueba no disponible/);
    assert.equal(Object.values(manifest.node).some(entry => entry.exportedName === "restoreLaboratoryAnalysis"), false);
    await waitFor(() => evaluate(`(() => { const button = document.querySelector('button[aria-label="Página siguiente"]'); return button && Object.keys(button).some(key => key.startsWith("__reactProps")); })()`), "interactive pagination after redirect");
    await evaluate(`document.querySelector('button[aria-label="Página siguiente"]').click()`);
    await waitFor(() => evaluate('location.search.includes("page=1") && document.querySelector("table tbody")?.textContent.includes("Prueba 012")'), "next page");
    await evaluate(`document.querySelector('button[aria-label="Página anterior"]').click()`);
    await waitFor(() => evaluate('document.querySelector("table tbody")?.textContent.includes("Prueba 002")'), "previous page");
    await evaluate('Array.from(document.querySelectorAll("button")).find(button => button.textContent.trim() === "Crear prueba").click()');
    await waitFor(() => evaluate('!!document.querySelector("dialog[open] #analysis-name")'), "creation modal");
    await command("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    const dialogFits = await evaluate('(() => { const dialog = document.querySelector("dialog[open]"); return dialog.scrollHeight <= dialog.clientHeight + 1 && dialog.scrollWidth <= dialog.clientWidth + 1; })()');
    assert.equal(dialogFits, true, "creation form with eight sample types fits without scrolling on desktop");
    await writeFile(".next/analysis-form-layout.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await command("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
    await command("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape" });
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), true);
    await command("Input.dispatchMouseEvent", { type: "mousePressed", x: 5, y: 5, button: "left", clickCount: 1 });
    await command("Input.dispatchMouseEvent", { type: "mouseReleased", x: 5, y: 5, button: "left", clickCount: 1 });
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), true);
    assert.equal(await evaluate('document.querySelector(\'dialog[open] button[type="submit"]\').disabled'), true);
    assert.equal(writes, 1);
    await evaluate(`(() => {
      const input = document.querySelector("#analysis-name");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Prueba creada desde formulario");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
    await evaluate('document.querySelector("#analysis-category").click()');
    await waitFor(() => evaluate('!!document.querySelector("dialog[open] [role=listbox]")'), "category options in creation modal");
    assert.equal(await evaluate('Array.from(document.querySelectorAll("dialog[open] [role=option]")).filter(option => option.querySelector("svg:not(.lucide-check)")).length'), 7);
    await writeFile(".next/analysis-category-select.png", Buffer.from((await command("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await evaluate('Array.from(document.querySelectorAll("dialog[open] [role=option]")).find(option => option.textContent.trim() === "Hematología").click()');
    await waitFor(() => evaluate('document.querySelector("#analysis-category")?.textContent.includes("Hematología")'), "category selected by ID");
    await evaluate(`document.querySelector('dialog[open] input[name="sampleTypeIds"][value="41"]').click()`);
    await evaluate(`document.querySelector('dialog[open] input[name="sampleTypeIds"][value="57"]').click()`);
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("se creó como borrador")'), "creation success");
    assert.equal(writes, 2);
    assert.equal(rows.at(-1).name, "Prueba creada desde formulario");
    assert.deepEqual(rows.at(-1).sampleTypeIds, [41, 57]);
    assert.equal(writes, 2);
    await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "explicit close");
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await evaluate(`document.querySelector('button[aria-label="Última página"]').click()`);
    await waitFor(() => evaluate('document.querySelector("table tbody")?.textContent.includes("Prueba creada desde formulario")'), "created test page");
    await evaluate(`document.querySelector('button[aria-label="Eliminar Prueba creada desde formulario"]').click()`);
    await waitFor(() => evaluate('document.querySelector("dialog[open]")?.textContent.includes("Se eliminará «Prueba creada desde formulario»")'), "created test confirmation");
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector(\'[data-toast-notice][role=status]\')?.textContent.includes("se eliminó correctamente")'), "test logically deleted");
    assert.equal(analysisDeletions, 2);
    assert.ok(rows.find(row => row.name === "Prueba creada desde formulario").archivedAt);
    await closeModal();
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    assert.equal(await evaluate('document.querySelector("table").getBoundingClientRect().width > document.querySelector("table").parentElement.clientWidth'), true);
  });

  await t.test("can explicitly clear sample associations when editing", async () => {
    permissions = allPermissions;
    const analysis = rows.find(row => !row.archivedAt);
    analysis.sampleTypeIds = [41, 57];
    const result = await update(analysis.id, { name: analysis.name, description: analysis.description ?? "", analysisTypeId: String(analysis.analysisTypeId), sampleTypeIds: [] });
    assert.match(await result.text(), /"success":true/);
    assert.deepEqual(analysis.sampleTypeIds, []);
  });

  await t.test("distinguishes an empty catalog from a broken response", async () => {
    rows = [];
    assert.match(await (await get("/admin/pruebas")).text(), /Todavía no hay pruebas registradas/);
    malformed = true;
    const html = await (await get("/admin/pruebas")).text();
    assert.doesNotMatch(html, /Todavía no hay pruebas registradas/);
    assert.match(html, /digest|data-dgst/);
    malformed = false;
  });
});
