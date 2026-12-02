import assert from "node:assert/strict";
import test from "node:test";
import { isGenericEmail } from "./email-policy.ts";

test("blocks role-based inboxes and accepts named work addresses", () => {
  assert.equal(isGenericEmail("hello@example.com"), true);
  assert.equal(isGenericEmail("customer-success@example.com"), true);
  assert.equal(isGenericEmail("noreply@example.com"), true);
  assert.equal(isGenericEmail("alex.morgan@example.com"), false);
});
