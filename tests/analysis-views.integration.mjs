import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { access, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { analysisId } from "./helpers/analysis-ids.mjs";

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function listen(server) {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return server.address().port;
}
async function freePort() {
  const probe = createServer();
  const port = await listen(probe);
  await new Promise(resolve => probe.close(resolve));
  return port;
}
async function waitFor(check, label) {
  for (let i = 0; i < 150; i++) {
    try { const value = await check(); if (value) return value; } catch {}
    await delay(100);
  }
  throw new Error(`Tiempo agotado: ${label}`);
}

test("public indications and view tracking", async t => {
  const attempts = [];
  const counted = new Set();
  let viewsUnavailable = false;
  let detailUnavailable = false;
  const first = { id: analysisId(1), name: "Prueba Uno", description: "Descripción Uno", analysisTypeId: 101, status: "PUBLISHED" };
  const second = { ...first, id: analysisId(2), name: "Prueba Dos" };
  const additional = Array.from({ length: 10 }, (_, index) => ({
    id: analysisId(index + 3), name: `Prueba ${index + 3}`, description: null, analysisTypeId: 100, status: "PUBLISHED",
  }));
  const publishedAnalyses = [first, second, ...additional];
  const allAnalyses = [...publishedAnalyses, { ...first, id: analysisId(13), name: "Borrador privado", status: "DRAFT" }];
  const backend = createServer(async (request, response) => {
    assert.equal(request.headers.authorization, undefined, "public requests must not forward credentials");
    assert.equal(request.headers.cookie, undefined);
    const url = new URL(request.url, "http://backend");
    response.setHeader("Content-Type", "application/json");
    const page = Number(url.searchParams.get("page") ?? 0);
    const paged = (content, totalPages = 1) => response.end(JSON.stringify({ content, page, size: 100, totalPages, totalElements: totalPages }));
    if (url.pathname === "/api/v1/analysis-types") {
      paged([{ id: page ? 101 : 100, name: page ? "Categoría real" : "Otra categoría", description: null }], 2); return;
    }
    if (url.pathname === "/api/v1/statistics/views/public-ranking") {
      response.end(JSON.stringify(publishedAnalyses.map((analysis, index) => ({
        analysisId: analysis.id, visits: publishedAnalyses.length - index,
      })))); return;
    }
    if (url.pathname === "/api/v1/laboratory-analyses") {
      paged(allAnalyses.slice(page * 10, (page + 1) * 10), 2); return;
    }
    const match = url.pathname.match(/^\/api\/v1\/laboratory-analyses\/([0-9a-f-]{36})(?:\/(\w+))?$/);
    if (!match) { response.writeHead(404).end("{}"); return; }
    const id = match[1];
    const section = match[2];
    if (section === "views") {
      let body = "";
      for await (const chunk of request) body += chunk;
      const parsed = JSON.parse(body);
      attempts.push({ id, body: parsed });
      assert.deepEqual(Object.keys(parsed), ["visitorId"]);
      if (![first.id, second.id].includes(id)) { response.writeHead(404).end("{}"); return; }
      if (viewsUnavailable) { response.writeHead(503).end("{}"); return; }
      counted.add(`${id}:${parsed.visitorId}`);
      response.writeHead(204).end(); return;
    }
    if (![first.id, second.id].includes(id)) { response.writeHead(404).end("{}"); return; }
    if (!section) { response.end(JSON.stringify(id === first.id ? first : second)); return; }
    if (detailUnavailable) { response.writeHead(503).end("{}"); return; }
    const fields = { conditions: "condition", indications: "indication", interpretations: "interpretation" };
    if (!fields[section]) { response.writeHead(404).end("{}"); return; }
    // Two pages intentionally out of display order.
    paged([{ id: page + 1, laboratoryAnalysisId: id, displayOrder: page ? 0 : 1, [fields[section]]: `${section} ${page ? "primero" : "segundo"}` }], 2);
  });
  const backendPort = await listen(backend);
  t.after(() => new Promise(resolve => backend.close(resolve)));
  const port = await freePort();
  const origin = `http://127.0.0.1:${port}`;
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NODE_ENV: "production", BACKEND_API_URL: `http://127.0.0.1:${backendPort}/api/v1`, BACKEND_API_TIMEOUT_MS: "1000" },
    stdio: "ignore", windowsHide: true,
  });
  t.after(() => next.kill());
  await waitFor(async () => (await fetch(`${origin}/login`)).ok, "Next.js");
  const visitorId = "11111111-1111-4111-8111-111111111111";
  const post = (id, body, extraHeaders = {}) => fetch(`${origin}/api/tests/${id}/views`, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin, ...extraHeaders }, body: JSON.stringify(body),
  });

  await t.test("catalog loads published pages and GETs never record visits", async () => {
    const html = await (await fetch(`${origin}/test-indications`)).text();
    assert.match(html, /Prueba Uno/);
    assert.match(html, /Prueba Dos/);
    assert.match(html, /Abrir filtros/);
    assert.doesNotMatch(html, /Borrador privado/);
    const detail = await (await fetch(`${origin}/test-indications/${first.id}`)).text();
    assert.match(detail, /indications primero/);
    assert.match(detail, /indications segundo/);
    assert.ok(detail.indexOf("indications primero") < detail.indexOf("indications segundo"));
    assert.equal(attempts.length, 0);
  });
  await t.test("view route validates inputs and forwards only a visitor UUID", async () => {
    for (const [id, body] of [["0", { visitorId }], ["1", { visitorId }], [first.id, {}], [first.id, { visitorId: "bad-id" }]]) {
      assert.equal((await post(id, body)).status, 400);
    }
    assert.equal((await post(first.id, { visitorId }, { Origin: "https://external.example" })).status, 403);
    assert.equal(attempts.length, 0);
    assert.equal((await post(first.id, { visitorId, viewedAt: "1999-01-01", email: "ignored" }, { Authorization: "Bearer ignored", Cookie: "acapulco_session=ignored" })).status, 204);
    assert.deepEqual(attempts.at(-1), { id: first.id, body: { visitorId } });
    assert.equal((await post(analysisId(999), { visitorId })).status, 404);
    viewsUnavailable = true;
    assert.equal((await post(first.id, { visitorId })).status, 503);
    viewsUnavailable = false;
    attempts.length = 0;
    counted.clear();
  });

  await t.test("browser records only displayed detail, reuses identity and tolerates failures", { timeout: 45000 }, async browserTest => {
    const edge = process.env.EDGE_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
    try { await access(edge); } catch { browserTest.skip("Set EDGE_PATH to run the real-browser checks."); return; }
    const profile = await mkdtemp(join(tmpdir(), "acapulco-views-"));
    const debugPort = await freePort();
    const browser = spawn(edge, ["--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-background-networking", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore", windowsHide: true });
    browserTest.after(async () => {
      browser.kill();
      // Only remove the unique temporary profile created by this test.
      const target = resolve(profile);
      if (dirname(target) === resolve(tmpdir()) && basename(target).startsWith("acapulco-views-")) {
        await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
      }
    });
    const target = await waitFor(async () => (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find(page => page.type === "page"), "Edge");
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.addEventListener("open", resolve, { once: true }); socket.addEventListener("error", reject, { once: true }); });
    const pending = new Map();
    let messageId = 0;
    socket.addEventListener("message", event => {
      const message = JSON.parse(event.data);
      if (!message.id) return;
      const handler = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) handler?.reject(new Error(message.error.message)); else handler?.resolve(message.result);
    });
    const command = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++messageId;
      const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 5000);
      pending.set(id, { resolve: value => { clearTimeout(timeout); resolve(value); }, reject: error => { clearTimeout(timeout); reject(error); } });
      socket.send(JSON.stringify({ id, method, params }));
    });
    browserTest.after(() => socket.close());
    const evaluate = async expression => {
      const value = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (value.exceptionDetails) throw new Error(value.exceptionDetails.text);
      return value.result.value;
    };
    const navigate = async (path, text) => {
      await command("Page.navigate", { url: `${origin}${path}` });
      await waitFor(() => evaluate(`location.pathname === ${JSON.stringify(path)} && document.body.textContent.includes(${JSON.stringify(text)})`), text);
    };
    await command("Page.enable");
    await command("Emulation.setDeviceMetricsOverride", { width: 1517, height: 900, deviceScaleFactor: 1, mobile: false });
    await navigate("/test-indications", "Prueba Uno");
    await waitFor(() => evaluate(`(() => { const button = document.querySelector('[aria-label="Paginación de pruebas"] button:last-child'); return button && Object.keys(button).some(key => key.startsWith("__reactProps")); })()`), "interactive catalog pagination");
    const firstLink = `a[href="/test-indications/${first.id}"]`;
    await waitFor(() => evaluate(`document.querySelector(${JSON.stringify(firstLink)})?.getBoundingClientRect().height > 0`), "catalog link");
    const desktopDimensions = await evaluate(`(() => {
      const search = document.querySelector('input[type="search"]')?.parentElement.getBoundingClientRect();
      const badge = document.querySelector('button[aria-label="Abrir filtros"]')?.getBoundingClientRect();
      const card = document.querySelector(${JSON.stringify(firstLink)});
      const cardBounds = card?.getBoundingClientRect();
      const cards = document.querySelectorAll('section[aria-label="Pruebas de laboratorio"] a[href^="/test-indications/"]');
      return {
        searchWidth: search && Math.round(search.width), searchHeight: search && Math.round(search.height),
        searchOpacity: getComputedStyle(document.querySelector('input[type="search"]')).opacity,
        badgeHeight: badge && Math.round(badge.height), cardHeight: cardBounds && Math.round(cardBounds.height),
        cardCount: cards.length,
        columns: card && getComputedStyle(card.parentElement).gridTemplateColumns.split(" ").length,
        title: card?.querySelector("span")?.textContent.trim(), cardText: card?.textContent.trim(),
      };
    })()`);
    console.log("Desktop catalog dimensions:", desktopDimensions);
    assert.ok(desktopDimensions.searchWidth > 560);
    assert.equal(desktopDimensions.searchHeight, 58);
    assert.equal(desktopDimensions.searchOpacity, "1");
    assert.equal(desktopDimensions.badgeHeight, 50);
    assert.equal(desktopDimensions.cardHeight, 92);
    assert.equal(desktopDimensions.cardCount, 10);
    assert.equal(desktopDimensions.columns, 3);
    assert.equal(desktopDimensions.title, "Prueba Uno");
    assert.equal(desktopDimensions.cardText, "Prueba Uno");
    await evaluate(`document.querySelector('[aria-label="Paginación de pruebas"] button:last-child').click()`);
    await waitFor(() => evaluate(`!!document.querySelector('a[href="/test-indications/${analysisId(11)}"]')`), "second catalog page");
    const secondPageCount = await evaluate('document.querySelectorAll(\'section[aria-label="Pruebas de laboratorio"] a[href^="/test-indications/"]\').length');
    console.log("Second catalog page card count:", secondPageCount);
    assert.equal(secondPageCount, 2);
    await evaluate(`document.querySelector('[aria-label="Paginación de pruebas"] button:first-child').click()`);
    await waitFor(() => evaluate(`!!document.querySelector(${JSON.stringify(firstLink)})`), "first catalog page");
    await evaluate(`document.querySelector('button[aria-label="Abrir filtros"]').click()`);
    await waitFor(() => evaluate('document.querySelectorAll("dialog[open] input[type=checkbox]").length === 2'), "category checkboxes");
    assert.equal(await evaluate('!!document.querySelector("dialog[open] input[type=search]")'), false);
    await evaluate(`document.querySelector('dialog[open] input[value="101"]').click()`);
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate(`!document.querySelector("dialog[open]") && document.querySelectorAll('section[aria-label="Pruebas de laboratorio"] a[href^="/test-indications/"]').length === 2`), "applied category filter");
    assert.equal(await evaluate(`document.querySelectorAll('[aria-label="Categorías aplicadas"] li').length`), 1);
    await evaluate(`document.querySelector('button[aria-label^="Abrir filtros"]').click()`);
    await waitFor(() => evaluate('!!document.querySelector("dialog[open]")'), "reopen public filters");
    assert.equal(await evaluate(`document.querySelector('dialog[open] input[value="101"]').checked`), true);
    await evaluate(`document.querySelector('dialog[open] input[value="100"]').click()`);
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate(`document.querySelectorAll('[aria-label="Categorías aplicadas"] li').length === 2 && document.querySelectorAll('section[aria-label="Pruebas de laboratorio"] a[href^="/test-indications/"]').length === 10`), "multiple categories use union");
    await evaluate(`document.querySelector('button[aria-label="Quitar categoría Otra categoría"]').click()`);
    await waitFor(() => evaluate(`document.querySelectorAll('[aria-label="Categorías aplicadas"] li').length === 1 && document.querySelectorAll('section[aria-label="Pruebas de laboratorio"] a[href^="/test-indications/"]').length === 2`), "remove one category badge");
    await evaluate(`document.querySelector('button[aria-label^="Abrir filtros"]').click()`);
    await waitFor(() => evaluate('!!document.querySelector("dialog[open]")'), "reopen filters to clear");
    await evaluate(`[...document.querySelectorAll('dialog[open] button')].find(button => button.textContent.includes("Limpiar filtros")).click()`);
    await waitFor(() => evaluate(`!document.querySelector("dialog[open]") && !document.querySelector('[aria-label="Categorías aplicadas"]') && document.querySelectorAll('section[aria-label="Pruebas de laboratorio"] a[href^="/test-indications/"]').length === 10`), "cleared public filters");
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    const mobileDimensions = await evaluate(`(() => {
      const card = document.querySelector(${JSON.stringify(firstLink)});
      const search = document.querySelector('input[type="search"]')?.parentElement.getBoundingClientRect();
      const categories = document.querySelector('button[aria-label="Abrir filtros"]');
      return {
        columns: card && getComputedStyle(card.parentElement).gridTemplateColumns.split(" ").length,
        filterWidth: Math.round(categories.getBoundingClientRect().width),
        cardWidth: card && Math.round(card.getBoundingClientRect().width),
        searchWidth: search && Math.round(search.width),
      };
    })()`);
    console.log("Mobile catalog dimensions:", mobileDimensions);
    assert.equal(mobileDimensions.columns, 1);
    assert.equal(mobileDimensions.filterWidth, 50);
    assert.ok(mobileDimensions.cardWidth <= 390);
    assert.ok(mobileDimensions.searchWidth <= 390);
    await command("Emulation.setDeviceMetricsOverride", { width: 1517, height: 900, deviceScaleFactor: 1, mobile: false });
    await delay(300);
    assert.equal(attempts.length, 0, "catalog and prefetch must not create views");
    await evaluate(`document.querySelector(${JSON.stringify(firstLink)}).click()`);
    await waitFor(() => attempts.length === 1, "first displayed view");
    assert.match(await evaluate("document.body.innerText"), /indications primero/);
    const stored = await evaluate('localStorage.getItem("acapulco.visitorId")');
    assert.equal(attempts[0].body.visitorId, stored);
    await navigate(`/test-indications/${analysisId(1)}`, "indications primero");
    await waitFor(() => attempts.length === 2, "reload view");
    assert.equal(attempts[1].body.visitorId, stored);
    assert.equal(counted.size, 1, "backend deduplicates repeat visits");
    await navigate(`/test-indications/${analysisId(2)}`, "Prueba Dos");
    await waitFor(() => attempts.length === 3, "second analysis view");
    assert.equal(attempts[2].body.visitorId, stored);
    assert.equal(counted.size, 2);

    viewsUnavailable = true;
    await navigate(`/test-indications/${analysisId(1)}`, "indications primero");
    await waitFor(() => attempts.length === 4, "failed statistics request");
    await delay(300);
    assert.equal(attempts.length, 4, "no automatic retries");
    assert.match(await evaluate("document.body.innerText"), /indications primero/);
    viewsUnavailable = false;

    await navigate(`/test-indications/${analysisId(999)}`, "Prueba no disponible");
    await delay(200);
    assert.equal(attempts.length, 4);
    detailUnavailable = true;
    await navigate(`/test-indications/${analysisId(1)}`, "No se pudo cargar la información de laboratorio");
    assert.equal(attempts.length, 4, "failed detail loads must not count");
    detailUnavailable = false;

    const visibilityScript = await command("Page.addScriptToEvaluateOnNewDocument", {
      source: 'Object.defineProperty(document, "visibilityState", { configurable: true, get: () => window.testVisibility ?? "hidden" });',
    });
    await navigate(`/test-indications/${analysisId(2)}`, "Prueba Dos");
    await delay(200);
    assert.equal(attempts.length, 4, "hidden tabs must wait before recording");
    await evaluate('window.testVisibility = "visible"; document.dispatchEvent(new Event("visibilitychange"));');
    await waitFor(() => attempts.length === 5, "visible tab view");
    await evaluate('document.dispatchEvent(new Event("visibilitychange"));');
    await delay(200);
    assert.equal(attempts.length, 5, "visibility changes must not repeat the same opening");
    await command("Page.removeScriptToEvaluateOnNewDocument", { identifier: visibilityScript.identifier });

    await command("Page.addScriptToEvaluateOnNewDocument", { source: 'Storage.prototype.getItem = function() { throw new Error("blocked"); }; Storage.prototype.setItem = function() { throw new Error("blocked"); };' });
    await navigate(`/test-indications/${analysisId(1)}`, "indications primero");
    await waitFor(() => attempts.length === 6, "storage fallback");
    assert.match(attempts.at(-1).body.visitorId, /^[0-9a-f-]{36}$/);
  });
});
