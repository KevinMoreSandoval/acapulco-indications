import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { test } from "node:test";
import { openBrowser, waitFor } from "./helpers/browser.mjs";

// Run a production build first. Only the local mock backend receives passwords.
test("the invitation page saves a password without asking for an email or logging in", { timeout: 60000 }, async t => {
  const writes = [];
  const validToken = "a".repeat(43);
  const expiredToken = "b".repeat(43);
  const backend = createServer(async (request, response) => {
    response.setHeader("Content-Type", "application/json");
    if (request.url !== "/api/v1/auth/password-setup" || request.method !== "POST") { response.writeHead(404).end("{}"); return; }
    let raw = ""; for await (const chunk of request) raw += chunk;
    const body = JSON.parse(raw);
    writes.push({ body, authorization: request.headers.authorization });
    if (body.token !== validToken) { response.writeHead(400).end("{}"); return; }
    response.writeHead(204).end();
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
    stdio: "ignore", windowsHide: true,
  });
  t.after(() => next.kill());
  await waitFor(async () => (await fetch(`${origin}/crear-contrasena`)).ok, "Next.js");
  const browser = await openBrowser(t);
  if (!browser) return;
  const { command, evaluate } = browser;
  const contains = text => evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);
  const setText = (selector, value) => evaluate(`(() => { const input = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)}); input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  async function open(token = "") {
    await command("Page.navigate", { url: "about:blank" });
    await command("Page.navigate", { url: `${origin}/crear-contrasena${token ? `#token=${token}` : ""}` });
  }

  await open();
  await waitFor(() => contains("Necesitas una invitación válida"), "missing invitation");
  assert.equal(writes.length, 0);
  await open(validToken);
  await waitFor(() => evaluate("!!document.querySelector('#setup-password')"), "password form");
  assert.equal(await evaluate("location.hash + location.search"), "");
  assert.equal(await evaluate("!!document.querySelector('input[type=email]')"), false);
  await setText("#setup-password", "Mi frase personal 123");
  await setText("#setup-confirmation", "Otra frase personal 123");
  await evaluate("document.querySelector('form').requestSubmit()");
  await waitFor(() => contains("Las contraseñas no coinciden"), "confirmation mismatch");
  assert.equal(writes.length, 0);
  await setText("#setup-confirmation", "Mi frase personal 123");
  await evaluate("document.querySelector('form').requestSubmit()");
  await waitFor(() => contains("Contraseña creada"), "saved password");
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0].body, { token: validToken, password: "Mi frase personal 123" });
  assert.equal(writes[0].authorization, undefined);
  assert.equal(await evaluate("document.querySelector('a')?.getAttribute('href')"), "/login");
  assert.equal(await evaluate("document.querySelectorAll('input').length"), 0);
  assert.equal(await evaluate("localStorage.length + sessionStorage.length"), 0);

  await open(expiredToken);
  await waitFor(() => evaluate("!!document.querySelector('#setup-password')"), "expired invitation form");
  await setText("#setup-password", "Mi frase personal 123");
  await setText("#setup-confirmation", "Mi frase personal 123");
  await evaluate("document.querySelector('form').requestSubmit()");
  await waitFor(() => contains("El enlace venció"), "expired invitation message");
  assert.equal(await evaluate("document.querySelectorAll('input').length"), 0);
});
