import assert from "node:assert/strict";
import test from "node:test";
import { hasFreeOfferLanguage, isGenericEmail } from "./email-policy.ts";

test("blocks role-based inboxes and accepts named work addresses", () => {
  assert.equal(isGenericEmail("hello@example.com"), true);
  assert.equal(isGenericEmail("customer-success@example.com"), true);
  assert.equal(isGenericEmail("noreply@example.com"), true);
  assert.equal(isGenericEmail("alex.morgan@example.com"), false);
});

test("detects free offers in outreach copy", () => {
  assert.equal(hasFreeOfferLanguage("We can offer free credits for the first role."), true);
  assert.equal(hasFreeOfferLanguage("A complimentary pilot would be a good fit."), true);
  assert.equal(hasFreeOfferLanguage("I noticed your recent post about hiring."), false);
});
