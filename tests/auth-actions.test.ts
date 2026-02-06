import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeAuthError,
  toSafeOrigin,
  validateEmailAuthInput,
  validateOAuthInput,
} from "../app/auth/auth-helpers";

test("validateEmailAuthInput requires full name for registration", () => {
  const result = validateEmailAuthInput({
    mode: "register",
    email: "player@example.com",
    password: "password123",
  });

  assert.equal(result.success, false);
});

test("validateEmailAuthInput accepts login without full name", () => {
  const result = validateEmailAuthInput({
    mode: "login",
    email: "player@example.com",
    password: "password123",
  });

  assert.equal(result.success, true);
});

test("validateEmailAuthInput trims values for register", () => {
  const result = validateEmailAuthInput({
    mode: "register",
    fullName: "  Pro Player  ",
    email: "PLAYER@EXAMPLE.COM",
    password: "password123",
  });

  assert.equal(result.success, true);
  if (!result.success) return;

  assert.equal(result.data.fullName, "Pro Player");
  assert.equal(result.data.email, "player@example.com");
});

test("validateOAuthInput rejects unsupported providers", () => {
  const result = validateOAuthInput({ provider: "github" });
  assert.equal(result.success, false);
});

test("normalizeAuthError maps common login/register auth messages", () => {
  assert.equal(
    normalizeAuthError("login", "Invalid login credentials"),
    "Invalid email or password.",
  );
  assert.equal(
    normalizeAuthError("login", "Email not confirmed"),
    "Please verify your email before signing in.",
  );
  assert.equal(
    normalizeAuthError("register", "User already registered"),
    "An account with this email already exists. Please sign in instead.",
  );
});

test("toSafeOrigin only accepts valid http/https origins", () => {
  assert.equal(toSafeOrigin("https://example.com/path?q=1"), "https://example.com");
  assert.equal(toSafeOrigin("javascript:alert(1)"), null);
  assert.equal(toSafeOrigin("not-a-url"), null);
});
