import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { openBrowser, waitFor } from "./helpers/browser.mjs";

// Uses only an isolated backend; no real credentials or catalog writes.
// Run `npm run build` before this test.
test("laboratory tests use real pagination and permission-checked creation", async t => {
  let role = "ADMIN";
  let permissions = ["CATALOG_CREATE", "CATALOG_READ_DRAFTS"];
  let unavailable = false;
  let malformed = false;
  let categoryMissing = false;
  let writes = 0;
  let rows = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, name: `Prueba ${String(i + 1).padStart(3, "0")}`, description: i ? "Descripción de prueba" : "<script>alert(1)</script>", analysisTypeId: i % 2 ? 2 : 1, status: i % 2 ? "DRAFT" : "PUBLISHED" }));
  const backend = createServer(async (request, response) => {
    response.setHeader("Content-Type", "application/json");
    const url = new URL(request.url, "http://backend");
    if (request.headers.authorization !== "Bearer laboratory-test-session") { response.writeHead(401).end("{}"); return; }
    if (url.pathname === "/api/v1/auth/me") {
      response.end(JSON.stringify({ email: "lab@example.com", firstName: "Laboratorio", roles: [role], permissions })); return;
    }
    if (url.pathname === "/api/v1/analysis-types") {
      response.end(JSON.stringify({ content: [{ id: 1, name: "Hematología", description: null }, { id: 2, name: "Bioquímica", description: null }], page: 0, totalPages: 1 })); return;
    }
    if (url.pathname !== "/api/v1/laboratory-analyses") { response.writeHead(404).end("{}"); return; }
    if (unavailable) { response.writeHead(503).end("{}"); return; }
    if (request.method === "GET") {
      if (malformed) { response.end(JSON.stringify({ content: [], totalElements: 999 })); return; }
      const page = Number(url.searchParams.get("page")), size = Number(url.searchParams.get("size"));
      response.end(JSON.stringify({ content: rows.slice(page * size, (page + 1) * size), page, size, totalElements: rows.length, totalPages: Math.ceil(rows.length / size) })); return;
    }
    let body = "";
    for await (const chunk of request) body += chunk;
    const values = JSON.parse(body);
    if (categoryMissing) { response.writeHead(404).end("{}"); return; }
    writes++;
    assert.deepEqual(Object.keys(values).sort(), ["analysisTypeId", "description", "name"]);
    assert.equal(values.analysisTypeId, 1);
    const created = { ...values, id: rows.length + 1, status: "DRAFT" };
    rows.push(created);
    response.writeHead(201).end(JSON.stringify(created));
  });
  await new Promise(resolve => backend.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => backend.close(resolve)));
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
  const manifest = JSON.parse(await readFile(".next/server/server-reference-manifest.json", "utf8"));
  const actionId = Object.entries(manifest.node).find(([, entry]) => entry.exportedName === "createLaboratoryAnalysis")[0];
  const create = (values, cookie = headers.Cookie) => fetch(`${origin}/admin/pruebas`, {
    method: "POST", headers: { "Next-Action": actionId, "Content-Type": "application/json", Origin: origin, Cookie: cookie }, body: JSON.stringify([values]),
  });
  const values = { name: " Nueva prueba ", description: "", analysisTypeId: "1" };

  await t.test("renders twenty rows, categories and states, and fetches the next page from the API", async () => {
    const html = await (await get("/admin/pruebas?size=20")).text();
    assert.match(html, /Crear prueba/);
    assert.match(html, /Prueba 001/); assert.match(html, /Prueba 020/); assert.doesNotMatch(html, /Prueba 021/);
    assert.match(html, /Hematología/); assert.match(html, /Bioquímica/); assert.match(html, /Publicada/); assert.match(html, /Borrador/);
    assert.match(html, /Mostrando <!-- -->1<!-- -->–<!-- -->20<!-- --> de <!-- -->23/);
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.doesNotMatch(html, /laboratory-test-session/);
    const second = await (await get("/admin/pruebas?page=1&size=20")).text();
    assert.match(second, /Prueba 021/); assert.match(second, /Prueba 023/); assert.doesNotMatch(second, /Prueba 001/);
    const small = await (await get("/admin/pruebas")).text();
    assert.match(small, /Prueba 010/); assert.doesNotMatch(small, /Prueba 011/);
    const invalid = await (await get("/admin/pruebas?page=-1&size=999")).text();
    assert.match(invalid, /Prueba 010/);
    const outOfRange = await get("/admin/pruebas?page=999");
    const redirect = outOfRange.headers.get("location") || await outOfRange.text();
    assert.match(redirect, /\/admin\/pruebas\?page=2/);
  });

  await t.test("validates mutations and rejects missing permissions, another role and expired sessions", async () => {
    assert.match(await (await create({ ...values, name: " " })).text(), /Revisa el nombre/);
    assert.match(await (await create({ ...values, analysisTypeId: "0" })).text(), /Revisa el nombre/);
    permissions = [];
    assert.match(await (await create(values)).text(), /No tienes permiso/);
    permissions = ["CATALOG_CREATE", "CATALOG_READ_DRAFTS"];
    role = "OTHER";
    assert.match(await (await create(values)).text(), /No tienes permiso/);
    role = "ADMIN";
    assert.match(await (await create(values, "")).text(), /Tu sesión venció/);
    assert.equal(writes, 0);
  });

  await t.test("creates a draft, refreshes the table and reports missing categories and outages", async () => {
    categoryMissing = true;
    assert.match(await (await create(values)).text(), /categoría seleccionada debe existir/);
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

  await t.test("browser paginates and creates through a modal that stays open after success", { timeout: 45000 }, async browserTest => {
    const browser = await openBrowser(browserTest);
    if (!browser) return;
    const { command, evaluate } = browser;
    await command("Network.setCookie", { name: "acapulco_session", value: "laboratory-test-session", url: origin });
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await command("Page.navigate", { url: `${origin}/admin/pruebas` });
    await waitFor(() => evaluate('document.querySelector("table tbody")?.textContent.includes("Prueba 001")'), "tests table");
    await waitFor(() => evaluate(`(() => { const button = document.querySelector('button[aria-label="Página siguiente"]'); return button && Object.keys(button).some(key => key.startsWith("__reactProps")); })()`), "interactive pagination");
    await evaluate(`document.querySelector('button[aria-label="Página siguiente"]').click()`);
    await waitFor(() => evaluate('location.search.includes("page=1") && document.querySelector("table tbody")?.textContent.includes("Prueba 011")'), "next page");
    await evaluate(`document.querySelector('button[aria-label="Página anterior"]').click()`);
    await waitFor(() => evaluate('document.querySelector("table tbody")?.textContent.includes("Prueba 001")'), "previous page");
    await evaluate('Array.from(document.querySelectorAll("button")).find(button => button.textContent.trim() === "Crear prueba").click()');
    await waitFor(() => evaluate('!!document.querySelector("dialog[open] #analysis-name")'), "creation modal");
    await command("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
    await command("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape" });
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), true);
    await command("Input.dispatchMouseEvent", { type: "mousePressed", x: 5, y: 5, button: "left", clickCount: 1 });
    await command("Input.dispatchMouseEvent", { type: "mouseReleased", x: 5, y: 5, button: "left", clickCount: 1 });
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), true);
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector("#analysis-name-error")?.textContent.includes("Ingresa el nombre")'), "required fields");
    assert.equal(writes, 1);
    await evaluate(`(() => {
      const input = document.querySelector("#analysis-name");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Prueba creada desde formulario");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      const select = document.querySelector("#analysis-category");
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(select, "1");
      select.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate('document.querySelector("dialog[open] [role=status]")?.textContent.includes("se creó como borrador")'), "creation success");
    assert.equal(writes, 2);
    assert.equal(rows.at(-1).name, "Prueba creada desde formulario");
    assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), true);
    assert.equal(await evaluate('document.querySelector("dialog[open] button[type=submit]").disabled'), true);
    await evaluate('document.querySelector("dialog[open] button[type=submit]").click()');
    assert.equal(writes, 2);
    await evaluate(`document.querySelector('dialog button[aria-label="Cerrar ventana"]').click()`);
    await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "explicit close");
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    assert.equal(await evaluate('document.querySelector("table").getBoundingClientRect().width > document.querySelector("table").parentElement.clientWidth'), true);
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
