import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { test } from "node:test";
import { openBrowser, waitFor } from "./helpers/browser.mjs";

test("user management with permissions, filtering and browser CRUD", async t => {
  const ownerId = randomUUID(), adminRole = randomUUID(), superRole = randomUUID();
  const roles = [{ id: adminRole, name: "ADMIN" }, { id: superRole, name: "SUPER_ADMIN" }];
  const ownerEmail = "super@example.com";
  const permissions = ["USERS_READ", "USERS_CREATE", "USERS_UPDATE", "USERS_DELETE", "USER_ROLES_MANAGE", "ROLES_READ"];
  let allowed = [...permissions];
  let failMutation = false;
  const writes = [];
  const users = [
    { id: ownerId, firstName: "Admin", lastName: "Sistema", email: ownerEmail, active: true, createdAt: "2026-11-19T00:39:00Z", roles: [roles[1]] },
    { id: randomUUID(), firstName: "Juan Carlos", lastName: "Vargas", email: "jvargas@example.com", active: true, createdAt: "2026-11-18T23:22:00Z", roles: [roles[0]] },
    { id: randomUUID(), firstName: "María", lastName: "Pérez", email: "mperez@example.com", active: false, createdAt: "2026-11-18T20:45:00Z", roles: [] },
  ];
  const backend = createServer(async (request, response) => {
    const url = new URL(request.url, "http://backend");
    response.setHeader("Content-Type", "application/json");
    if (request.headers.authorization !== "Bearer test-session") { response.writeHead(401).end("{}"); return; }
    if (url.pathname === "/api/v1/auth/me") { response.end(JSON.stringify({ email: ownerEmail, firstName: "Admin", lastName: "Sistema", profileImageUrl: "/assets/img/isotipo-dark.png", roles: ["SUPER_ADMIN"], permissions: allowed })); return; }
    if (url.pathname === "/api/v1/roles") { response.end(JSON.stringify({ content: roles, totalPages: 1 })); return; }
    if (!url.pathname.startsWith("/api/v1/user-management")) { response.writeHead(404).end("{}"); return; }
    if (request.method === "GET") {
      const search = (url.searchParams.get("search") ?? "").toLowerCase();
      const active = url.searchParams.get("active"), role = url.searchParams.get("roleId");
      const page = Number(url.searchParams.get("page") ?? 0), size = Number(url.searchParams.get("size") ?? 20);
      const result = users.filter(user => `${user.firstName} ${user.lastName} ${user.email}`.toLowerCase().includes(search)
        && (active === null || user.active === (active === "true")) && (!role || user.roles.some(item => item.id === role)));
      response.end(JSON.stringify({ content: result.slice(page * size, (page + 1) * size), page, size, totalElements: result.length, totalPages: Math.ceil(result.length / size) })); return;
    }
    writes.push({ method: request.method, path: url.pathname });
    if (failMutation) { response.writeHead(503).end("{}"); return; }
    const id = url.pathname.split("/")[4];
    const index = users.findIndex(user => user.id === id);
    if (request.method === "DELETE") { users.splice(index, 1); response.writeHead(204).end(); return; }
    let body = "";
    for await (const chunk of request) body += chunk;
    const values = JSON.parse(body);
    writes.at(-1).body = values;
    const account = { ...values, active: index >= 0 ? users[index].active : true, id: id ?? randomUUID(), roles: values.roleIds.map(role => roles.find(item => item.id === role)), createdAt: index >= 0 ? users[index].createdAt : "2026-11-30T17:00:00Z" };
    delete account.password; delete account.roleIds;
    if (index >= 0) users[index] = account; else users.push(account);
    response.writeHead(index >= 0 ? 200 : 201).end(JSON.stringify(account));
  });
  await new Promise(resolve => backend.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => backend.close(resolve)));
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, "127.0.0.1", resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NODE_ENV: "production", BACKEND_API_URL: `http://127.0.0.1:${backend.address().port}/api/v1` }, stdio: "ignore", windowsHide: true,
  });
  t.after(() => next.kill());
  await waitFor(async () => (await fetch(`${origin}/login`)).ok, "Next.js");
  const manifest = JSON.parse(await readFile(`${process.env.NEXT_BUILD_DIR ?? ".next"}/server/server-reference-manifest.json`, "utf8"));
  const action = (name, args) => fetch(`${origin}/superadmin/usuarios`, { method: "POST", headers: {
    "Next-Action": Object.entries(manifest.node).find(([, value]) => value.exportedName === name)[0],
    "Content-Type": "application/json", Origin: origin, Cookie: "acapulco_session=test-session",
  }, body: JSON.stringify(args) });

  await t.test("server data is real and actions enforce permissions", async () => {
    const anonymous = await fetch(`${origin}/superadmin/usuarios`, { redirect: "manual" });
    assert.equal(anonymous.headers.get("location"), "/login");
    const html = await (await fetch(`${origin}/superadmin/usuarios`, { headers: { Cookie: "acapulco_session=test-session" } })).text();
    assert.match(html, /Gestión de Usuarios/); assert.match(html, /Juan Carlos/); assert.match(html, /mperez@example.com/);
    allowed = ["USERS_READ"];
    const denied = await action("saveUser", [null, { firstName: "Test", lastName: "User", email: "new@example.com", roleIds: [adminRole] }]);
    assert.match(await denied.text(), /No tienes permisos/);
    assert.equal(writes.length, 0);
    allowed = [...permissions];
  });

  await t.test("browser creates edits filters and deletes with confirmation", { timeout: 45000 }, async browserTest => {
    const browser = await openBrowser(browserTest);
    if (!browser) return;
    const { command, evaluate } = browser;
    await command("Network.setCookie", { name: "acapulco_session", value: "test-session", url: origin });
    await command("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await command("Page.navigate", { url: `${origin}/superadmin/usuarios` });
    const bodyContains = text => evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);
    const clickText = text => evaluate(`Array.from(document.querySelectorAll('button')).find(button => button.textContent.trim() === ${JSON.stringify(text)} && button.getClientRects().length)?.click()`);
    const setText = (selector, value) => evaluate(`(() => { const input = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)}); input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await waitFor(() => bodyContains("Juan Carlos Vargas"), "users table");
    await waitFor(() => evaluate("document.querySelector('#desktop-sidebar [aria-label=\"Opciones de sesión de Admin Sistema\"] img')?.naturalWidth > 0"), "profile photo");
    assert.match(await evaluate("document.querySelector('#desktop-sidebar [aria-label=\"Opciones de sesión de Admin Sistema\"]').innerText"), /Admin Sistema/);
    assert.match(await evaluate("document.querySelector('#desktop-sidebar [aria-label=\"Opciones de sesión de Admin Sistema\"]').innerText"), /super@example.com/);
    await mkdir(".next/test-artifacts", { recursive: true });
    const desktop = await command("Page.captureScreenshot", { captureBeyondViewport: true });
    await writeFile(".next/test-artifacts/users-desktop.png", Buffer.from(desktop.data, "base64"));
    await setText('input[type="search"]', "no existe");
    await clickText("Buscar");
    await waitFor(() => bodyContains("No encontramos usuarios"), "empty search");
    assert.ok(await evaluate("!!document.querySelector('main svg')"));
    await clickText("Limpiar filtros");
    await waitFor(() => bodyContains("Juan Carlos Vargas"), "clear search");
    await clickText("Filtros");
    await evaluate("document.querySelector('#users-state-filter').click()");
    await waitFor(() => evaluate("!!document.querySelector('[role=listbox]')"), "state options");
    await evaluate(`Array.from(document.querySelectorAll('[role=option]')).find(option => option.textContent.trim() === 'Inactivo').click()`);
    await waitFor(() => evaluate("document.querySelectorAll('tbody tr').length === 1"), "inactive filter");
    assert.match(await evaluate("document.querySelector('tbody').innerText"), /María Pérez/);
    await clickText("Limpiar filtros");
    await waitFor(() => evaluate("document.querySelectorAll('tbody tr').length === 3"), "clear filters");
    await clickText("Nuevo usuario");
    await waitFor(() => evaluate("!!document.querySelector('dialog[open]')"), "new-user dialog");
    await command("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
    await command("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape" });
    await command("Input.dispatchMouseEvent", { type: "mousePressed", x: 5, y: 5, button: "left", clickCount: 1 });
    await command("Input.dispatchMouseEvent", { type: "mouseReleased", x: 5, y: 5, button: "left", clickCount: 1 });
    assert.ok(await evaluate("!!document.querySelector('dialog[open]')"), "Escape and backdrop must not close the modal");
    assert.equal(await evaluate("!!document.querySelector('#user-password, #user-active')"), false);
    for (const [id, value] of [["user-first-name", "Ana"], ["user-last-name", "López"], ["user-email", "ana@example.com"]]) await setText(`#${id}`, value);
    await evaluate("document.querySelector('#user-role').click()");
    await waitFor(() => evaluate("!!document.querySelector('dialog[open] [role=listbox]')"), "role options inside modal");
    await evaluate(`Array.from(document.querySelectorAll('dialog[open] [role=option]')).find(option => option.textContent.trim() === 'Administrador de laboratorio').click()`);
    await clickText("Guardar usuario");
    await waitFor(() => bodyContains("Usuario creado. Se envió la invitación"), "created user");
    assert.equal(users.length, 4);
    assert.equal(Object.hasOwn(writes.at(-1).body, "password"), false);
    assert.deepEqual(writes.at(-1).body.roleIds, [adminRole]);
    assert.equal(Object.hasOwn(writes.at(-1).body, "active"), false);
    assert.equal(users.find(user => user.email === "ana@example.com").active, true);
    assert.ok(await evaluate("!!document.querySelector('dialog[open]')"), "saving must wait for X to close");
    await evaluate(`document.querySelector('dialog[open] button[aria-label="Cerrar ventana"]').click()`);
    await waitFor(() => bodyContains("ana@example.com"), "new row");
    await evaluate(`document.querySelector('button[aria-label="Editar a ana@example.com"]').click()`);
    await waitFor(() => evaluate("!!document.querySelector('dialog[open]')"), "edit dialog");
    await setText("#user-first-name", "Ana María");
    await clickText("Guardar usuario");
    await waitFor(() => bodyContains("Usuario actualizado correctamente."), "updated user");
    assert.equal(Object.hasOwn(writes.at(-1).body, "password"), false);
    assert.equal(Object.hasOwn(writes.at(-1).body, "active"), false);
    assert.deepEqual(writes.at(-1).body.roleIds, [adminRole]);
    assert.equal(users.find(user => user.email === "ana@example.com").firstName, "Ana María");
    await evaluate(`document.querySelector('dialog[open] button[aria-label="Cerrar ventana"]').click()`);
    await evaluate(`document.querySelector('summary[aria-label="Más acciones de ana@example.com"]').click()`);
    await evaluate(`document.querySelector('summary[aria-label="Más acciones de ana@example.com"]').closest('details').querySelector('button').click()`);
    await waitFor(() => evaluate("!!document.querySelector('dialog[open]')"), "delete confirmation");
    assert.match(await evaluate("document.querySelector('dialog[open]').innerText"), /ana@example.com/);
    assert.equal(users.length, 4, "confirmation must precede deletion");
    await evaluate(`Array.from(document.querySelectorAll('dialog[open] button')).find(button => button.textContent.trim() === 'Eliminar usuario').click()`);
    await waitFor(() => bodyContains("Usuario eliminado correctamente."), "deleted user");
    assert.equal(users.length, 3);
    assert.equal(users.find(user => user.email === "ana@example.com"), undefined);
    assert.ok(users.find(user => user.email === "jvargas@example.com"));
    assert.ok(await evaluate("!!document.querySelector('dialog[open]')"), "deleting must wait for X to close");
    await evaluate(`document.querySelector('dialog[open] button[aria-label="Cerrar ventana"]').click()`);

    failMutation = true;
    await clickText("Nuevo usuario");
    await waitFor(() => evaluate("!!document.querySelector('dialog[open]')"), "failure dialog");
    for (const [id, value] of [["user-first-name", "Test"], ["user-last-name", "Error"], ["user-email", "error@example.com"]]) await setText(`#${id}`, value);
    await clickText("Guardar usuario");
    await waitFor(() => bodyContains("No se pudo enviar el correo de invitación"), "save failure");
    assert.ok(await evaluate("!!document.querySelector('dialog[open]')"));
    assert.equal(users.length, 3);
    await clickText("Cancelar");
    assert.equal(await evaluate("!!document.querySelector('dialog[open]')"), false);
    failMutation = false;
    await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await waitFor(() => evaluate("document.documentElement.scrollWidth <= innerWidth"), "responsive user table");
    const mobile = await command("Page.captureScreenshot", { captureBeyondViewport: true });
    await writeFile(".next/test-artifacts/users-mobile.png", Buffer.from(mobile.data, "base64"));
  });
});
