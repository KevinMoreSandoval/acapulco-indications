import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { test } from "node:test";
import { analysisId } from "./helpers/analysis-ids.mjs";
import { openBrowser, waitFor } from "./helpers/browser.mjs";

// Run a production build first. All catalog/session data comes from this isolated fixture.
test("laboratory detail navigation and publication feedback", { timeout: 60000 }, async t => {
  const analysis = { id: analysisId(41), name: "Hemograma completo con evaluación de células sanguíneas y recuento diferencial", description: null,
    analysisTypeId: 7, sampleTypeIds: [], status: "DRAFT" };
  let publicationFailure = null;
  const backend = createServer((request, response) => {
    response.setHeader("Content-Type", "application/json");
    if (request.headers.authorization !== "Bearer breadcrumb-test-session") {
      response.writeHead(401).end("{}"); return;
    }
    const url = new URL(request.url, "http://backend");
    const path = url.pathname;
    if (path === "/api/v1/auth/me") {
      response.end(JSON.stringify({ email: "lab@example.com", firstName: "Laboratorio", roles: ["ADMIN"], permissions: ["CATALOG_READ_DRAFTS", "CATALOG_PUBLISH"] }));
    } else if (path === `/api/v1/laboratory-analyses/${analysis.id}/publication` && request.method === "PUT") {
      if (publicationFailure) {
        response.writeHead(publicationFailure.status, { "Content-Type": "application/problem+json" }).end(publicationFailure.body);
      } else {
        analysis.status = "PUBLISHED";
        response.end(JSON.stringify(analysis));
      }
    } else if (path === `/api/v1/laboratory-analyses/${analysis.id}`) {
      response.end(JSON.stringify(analysis));
    } else if (path === "/api/v1/laboratory-analyses") {
      response.end(JSON.stringify({ content: [analysis], page: 0, size: Number(url.searchParams.get("size") ?? 10), totalElements: 1, totalPages: 1 }));
    } else {
      response.end(JSON.stringify({ content: [], page: 0, totalPages: 0 }));
    }
  });
  await new Promise(resolve => backend.listen(0, "127.0.0.1", resolve));
  t.after(() => backend.close());
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, "127.0.0.1", resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NODE_ENV: "production", BACKEND_API_URL: `http://127.0.0.1:${backend.address().port}/api/v1` },
    stdio: "ignore", windowsHide: true,
  });
  t.after(() => server.kill());
  await waitFor(async () => (await fetch(`${origin}/login`)).ok, "test server");
  const browser = await openBrowser(t);
  if (!browser) return;
  const { command, evaluate } = browser;
  await command("Network.setCookie", { name: "acapulco_session", value: "breadcrumb-test-session", url: origin });
  await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await command("Page.navigate", { url: `${origin}/admin/pruebas/${analysis.id}` });
  const current = 'document.querySelector(\'nav[aria-label="Ruta de navegación"] [aria-current="page"]\')?.textContent';
  await waitFor(() => evaluate(`${current} === "Condiciones"`), "initial breadcrumb");
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(\'nav[aria-label="Ruta de navegación"] li\'), item => item.textContent)'),
    ["Pruebas", analysis.name, "Condiciones"]);
  await evaluate('document.querySelector("#tab-indications").click()');
  await waitFor(() => evaluate(`${current} === "Indicaciones"`), "indications breadcrumb");
  await evaluate('document.querySelector("#tab-indications").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))');
  await waitFor(() => evaluate(`${current} === "Interpretaciones"`), "keyboard breadcrumb");
  await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  assert.equal(await evaluate('document.querySelector(\'nav[aria-label="Ruta de navegación"]\').getBoundingClientRect().right <= innerWidth'), true);
  await evaluate('document.querySelector(\'nav[aria-label="Ruta de navegación"] a\').click()');
  await waitFor(() => evaluate('location.pathname === "/admin/pruebas"'), "breadcrumb link");
  await waitFor(() => evaluate(`${current} === "Pruebas"`), "breadcrumb cleanup");
  assert.equal(await evaluate('document.querySelectorAll(\'nav[aria-label="Ruta de navegación"] li\').length'), 1);
  await command("Page.navigate", { url: `${origin}/admin/pruebas/${analysis.id}` });
  await waitFor(() => evaluate(`${current} === "Condiciones"`), "breadcrumb after direct navigation");
  await evaluate('Array.from(document.querySelectorAll("button")).find(button => button.textContent.includes("Cambiar estado")).click()');
  await waitFor(() => evaluate('!!document.querySelector("dialog[open] form")'), "publication dialog");
  assert.match(await evaluate('document.querySelector("dialog[open]").textContent'), /al menos una condición, una indicación y una interpretación/);
  const detail = "No se puede publicar la prueba. Debe tener al menos una condición, una indicación y una interpretación. Falta: interpretación.";
  for (const failure of [
    { status: 409, body: JSON.stringify({ detail }), expected: detail },
    { status: 409, body: "", expected: "Verifica que tenga al menos una condición" },
    { status: 409, body: JSON.stringify({ detail: 42 }), expected: "Verifica que tenga al menos una condición" },
    { status: 409, body: "<html>Proxy error</html>", expected: "Verifica que tenga al menos una condición" },
    { status: 400, body: "{}", expected: "El estado solicitado no es válido" },
    { status: 500, body: JSON.stringify({ detail: "Internal database stack trace" }), expected: "El servicio no está disponible" },
  ]) {
    publicationFailure = failure;
    await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
    await waitFor(() => evaluate(`document.querySelector('[data-toast-notice][role="alert"]')?.textContent.includes(${JSON.stringify(failure.expected)})`), "specific publication error in toast");
    assert.equal(await evaluate('!!document.querySelector(\'dialog[open] [role="alert"]\')'), false);
    assert.equal(analysis.status, "DRAFT");
    assert.doesNotMatch(await evaluate('document.querySelector("[data-toast-notice]").textContent'), /250 caracteres|conflicto con los datos|Proxy error|Internal database/);
    await waitFor(() => evaluate('!document.querySelector(\'dialog[open] button[type="submit"]\').disabled'), "retry enabled");
  }
  publicationFailure = null;
  await evaluate('document.querySelector("dialog[open] form").requestSubmit()');
  await waitFor(() => evaluate('!document.querySelector("dialog[open]")'), "successful publication after retry");
  assert.equal(analysis.status, "PUBLISHED");
});
