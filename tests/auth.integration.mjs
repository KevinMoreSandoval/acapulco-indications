import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { test } from "node:test";
import { analysisId } from "./helpers/analysis-ids.mjs";
import { openBrowser, waitFor } from "./helpers/browser.mjs";

// Exercise the compiled Next.js app over HTTP against an isolated backend contract.
// Run `npm run build` first. No real credentials or database writes are used.
test("login, roles, session validation, CSRF and logout", async t => {
  const sessions = new Map();
  let unavailable = false;
  let logoutUnavailable = false;
  let serial = 0;
  let dashboardStatus = 200;
  let dashboardMetrics = {
    totalTests: 97, publishedTests: 81, draftTests: 16, activeUsers: 23, visitsLast30Days: 7654,
    testsByCategory: [{ categoryId: 1, name: "Bioquímica", totalTests: 60 }, { categoryId: 2, name: "Hematología", totalTests: 37 }],
    mostViewed: [{ analysisId: analysisId(1), name: "Hemograma", visits: 2000, uniqueVisitors: 1500 }],
  };
  let dashboardRequests = 0;
  const backend = createServer(async (request, response) => {
    response.setHeader("Content-Type", "application/json");
    if (unavailable) { response.writeHead(503).end("{}"); return; }
    if (request.url === "/api/v1/auth/login") {
      let body = "";
      for await (const chunk of request) body += chunk;
      const { email, password } = JSON.parse(body);
      if (email === "limited@example.com") {
        response.writeHead(429, { "Retry-After": "60" }).end("{}"); return;
      }
      if (password !== "test-password" || email === "inactive@example.com") {
        response.writeHead(401).end("{}"); return;
      }
      const token = `test-token-${++serial}`;
      const roles = email.startsWith("super") ? ["SUPER_ADMIN", "ADMIN"] : email.startsWith("admin") ? ["ADMIN"] : [];
      sessions.set(token, { email, roles, permissions: [] });
      response.end(JSON.stringify({ accessToken: token, tokenType: "Bearer", expiresAt: new Date(Date.now() + 1800000), expiresIn: 1800 }));
      return;
    }
    const token = request.headers.authorization?.replace(/^Bearer /, "");
    if (!sessions.has(token)) { response.writeHead(401).end("{}"); return; }
    if (request.url === "/api/v1/auth/logout") {
      if (logoutUnavailable) { response.writeHead(503).end("{}"); return; }
      sessions.delete(token);
      response.writeHead(204).end(); return;
    }
    if (request.url === "/api/v1/auth/me") { response.end(JSON.stringify(sessions.get(token))); return; }
    if (request.url.startsWith("/api/v1/laboratory-analyses?")) {
      response.end(JSON.stringify({ content: [{ id: analysisId(1), status: "PUBLISHED" }, { id: analysisId(2), status: "DRAFT" }], page: 0, totalPages: 1, totalElements: 2 })); return;
    }
    if (request.url === "/api/v1/statistics/dashboard") {
      dashboardRequests++;
      if (!sessions.get(token).roles.includes("SUPER_ADMIN")) { response.writeHead(403).end("{}"); return; }
      response.writeHead(dashboardStatus).end(JSON.stringify(dashboardMetrics)); return;
    }
    response.writeHead(404).end("{}");
  });
  await new Promise(resolve => backend.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => backend.close(resolve)));
  const portProbe = createServer();
  await new Promise(resolve => portProbe.listen(0, "127.0.0.1", resolve));
  const port = portProbe.address().port;
  await new Promise(resolve => portProbe.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NODE_ENV: "production", BACKEND_API_URL: `http://127.0.0.1:${backend.address().port}/api/v1`, BACKEND_API_TIMEOUT_MS: "1000" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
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
  const manifest = JSON.parse(await readFile(`${process.env.NEXT_BUILD_DIR ?? ".next"}/server/server-reference-manifest.json`, "utf8"));
  const actionId = name => Object.entries(manifest.node).find(([, entry]) => entry.exportedName === name)[0];
  const action = (name, args, cookie = "", requestOrigin = origin) => fetch(`${origin}/${name === "login" ? "login" : "cuenta"}`, {
    method: "POST", redirect: "manual",
    headers: { "Next-Action": actionId(name), "Content-Type": "application/json", Origin: requestOrigin, Cookie: cookie },
    body: JSON.stringify(args),
  });
  const signIn = email => action("login", [{ email, password: "test-password" }]);
  const get = (path, cookie = "") => fetch(`${origin}${path}`, { headers: { Cookie: cookie }, redirect: "manual" });

  await t.test("anonymous users cannot open protected pages", async () => {
    for (const path of ["/superadmin", "/admin", "/cuenta"]) {
      const response = await get(path);
      assert.equal(response.status, 307);
      assert.equal(response.headers.get("location"), "/login");
    }
  });
  await t.test("invalid credentials, inactive accounts, throttling and unavailable backend", async () => {
    for (const email of ["inactive@example.com", "limited@example.com"]) {
      const response = await signIn(email);
      assert.equal(response.headers.get("set-cookie"), null);
      assert.match(await response.text(), email.startsWith("limited") ? /60 segundos/ : /incorrectos/);
    }
    const invalid = await action("login", [{ email: "super@example.com", password: "wrong" }]);
    assert.match(await invalid.text(), /incorrectos/);
    unavailable = true;
    const response = await signIn("super@example.com");
    assert.match(await response.text(), /No se pudo conectar/);
    assert.equal(response.headers.get("set-cookie"), null);
    unavailable = false;
  });
  await t.test("superadmin session uses a protected cookie and renders the requested message", async () => {
    const response = await signIn("super@example.com");
    assert.match(await response.text(), /"destination":"\/superadmin"/);
    const cookieHeader = response.headers.get("set-cookie");
    for (const flag of [/HttpOnly/i, /Secure/i, /SameSite=lax/i, /Expires=/i]) assert.match(cookieHeader, flag);
    const cookie = cookieHeader.split(";")[0];
    const page = await get("/superadmin", cookie);
    const html = await page.text();
    assert.match(html, /Has iniciado sesión correctamente/);
    assert.match(html, />97</);
    assert.match(html, /16 en borrador/);
    assert.match(html, />81</);
    assert.match(html, />23</);
    assert.match(html, />7,654</);
    assert.ok(!html.includes("Datos de demostración"));
    assert.match(html, /Pruebas por estado/);
    assert.match(html, /Pruebas por categoría/);
    assert.match(html, /Pruebas más consultadas/);
    assert.match(html, /Hemograma encabeza las consultas/);
    assert.ok(!html.includes(cookie.split("=")[1]), "token must not appear in HTML");
    assert.equal((await get("/login", cookie)).headers.get("location"), "/superadmin");

    logoutUnavailable = true;
    const failedLogout = await action("logout", [], cookie);
    assert.match(await failedLogout.text(), /No se pudo cerrar/);
    assert.equal(failedLogout.headers.get("set-cookie"), null);
    logoutUnavailable = false;
    const logout = await action("logout", [], cookie);
    assert.match(logout.headers.get("set-cookie"), /acapulco_session=;/);
    assert.match(logout.headers.get("x-action-redirect"), /\/login/);
    assert.equal((await get("/superadmin", cookie)).headers.get("location"), "/login");
  });
  await t.test("dashboard charts render real data on desktop and mobile", { timeout: 30000 }, async browserTest => {
    const browser = await openBrowser(browserTest);
    if (!browser) return;
    const { command, evaluate } = browser;
    const response = await signIn("super@example.com");
    const cookie = response.headers.get("set-cookie").split(";")[0].split("=")[1];
    await command("Network.setCookie", { name: "acapulco_session", value: cookie, url: origin });
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
    await command("Page.navigate", { url: `${origin}/superadmin` });
    await waitFor(() => evaluate('document.querySelectorAll(".recharts-surface").length === 3'), "three dashboard charts");
    assert.equal(await evaluate('document.querySelectorAll(".recharts-pie-sector").length'), 2);
    assert.equal(await evaluate('document.querySelectorAll(".recharts-bar-rectangle").length'), 3);
    assert.match(await evaluate("document.body.innerText"), /Hemograma encabeza las consultas con 2,000 visitas/);
    await mkdir(".next/test-artifacts", { recursive: true });
    const desktop = await command("Page.captureScreenshot", { captureBeyondViewport: true });
    await writeFile(".next/test-artifacts/dashboard-charts-desktop.png", Buffer.from(desktop.data, "base64"));
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await waitFor(() => evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "mobile layout without horizontal page overflow");
    assert.equal(await evaluate('document.querySelectorAll(".recharts-surface").length'), 3);
    const mobile = await command("Page.captureScreenshot", { captureBeyondViewport: true });
    await writeFile(".next/test-artifacts/dashboard-charts-mobile.png", Buffer.from(mobile.data, "base64"));
  });
  await t.test("dashboard refreshes real counts and preserves zero values", async () => {
    const response = await signIn("super@example.com");
    const cookie = response.headers.get("set-cookie").split(";")[0];
    dashboardMetrics = { totalTests: 0, publishedTests: 0, draftTests: 0, activeUsers: 0, visitsLast30Days: 0, testsByCategory: [], mostViewed: [] };
    const requestsBefore = dashboardRequests;
    const html = await (await get("/superadmin", cookie)).text();
    assert.match(html, /0 en borrador/);
    assert.match(html, /Todavía no hay pruebas registradas/);
    assert.match(html, /Todavía no se han registrado visitas/);
    assert.ok((html.match(/>0<\/p>/g) ?? []).length >= 4);
    assert.ok(dashboardRequests > requestsBefore, "metrics must be fetched without shared caching");
  });
  await t.test("dashboard failures and malformed responses never render invented counts", async () => {
    const response = await signIn("super@example.com");
    const cookie = response.headers.get("set-cookie").split(";")[0];
    const validMetrics = dashboardMetrics;
    try {
      for (const status of [503, 200]) {
        dashboardStatus = status;
        dashboardMetrics = { totalTests: 98765 }; // Missing fields must fail validation even with HTTP 200.
        const html = await (await get("/superadmin", cookie)).text();
        assert.doesNotMatch(html, /Has iniciado sesión correctamente|>98,765<|Datos de demostración/);
        assert.match(html, /digest|data-dgst/); // Next streams server failures to the route error boundary.
      }
    } finally {
      dashboardStatus = 200;
      dashboardMetrics = validMetrics;
    }
  });
  await t.test("admin and custom roles cannot access superadmin; role changes apply immediately", async () => {
    const response = await signIn("admin@example.com");
    assert.match(await response.text(), /"destination":"\/admin"/);
    const cookie = response.headers.get("set-cookie").split(";")[0];
    assert.equal((await get("/superadmin", cookie)).headers.get("location"), "/admin");
    assert.match(await (await get("/admin", cookie)).text(), /Administración de laboratorio/);
    const token = cookie.slice(cookie.indexOf("=") + 1);
    sessions.get(token).roles = [];
    assert.equal((await get("/admin", cookie)).headers.get("location"), "/cuenta");
    sessions.delete(token);
    assert.equal((await get("/cuenta", cookie)).headers.get("location"), "/login");
    const custom = await signIn("custom@example.com");
    assert.match(await custom.text(), /"destination":"\/cuenta"/);
  });
  await t.test("cross-origin actions are rejected", async () => {
    const count = sessions.size;
    const response = await action("login", [{ email: "super@example.com", password: "test-password" }], "", "https://external.example");
    assert.equal(response.status, 500);
    assert.equal(sessions.size, count);
    assert.equal(response.headers.get("set-cookie"), null);
  });
});
