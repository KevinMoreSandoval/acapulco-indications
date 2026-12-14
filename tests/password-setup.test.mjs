import assert from "node:assert/strict";
import { test } from "node:test";
import { validatePasswordSetup } from "../src/features/auth/utils/validate-password-setup.ts";

test("password setup enforces the password length without silently trimming the secret", () => {
  for (const password of ["", " ".repeat(12), "short", "x".repeat(129)]) assert.ok(validatePasswordSetup(password, password));
  for (const password of ["x".repeat(12), "x".repeat(128), " mi frase personal larga "]) assert.equal(validatePasswordSetup(password, password), "");
});

test("confirmation must match exactly, including case and spaces", () => {
  assert.match(validatePasswordSetup("Mi frase personal", "mi frase personal"), /no coinciden/);
  assert.match(validatePasswordSetup("Mi frase personal ", "Mi frase personal"), /no coinciden/);
  assert.equal(validatePasswordSetup("Mi frase personal", "Mi frase personal"), "");
});
