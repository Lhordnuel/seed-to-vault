import assert from "node:assert/strict";
import test from "node:test";
import { getMissingSourcingConfiguration } from "./sourcing-prerequisites.ts";

const requiredConfiguration = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
  MODEL_API_KEY: "model-key",
  FIRECRAWL_API_KEY: "firecrawl-key",
};

test("reports missing core sourcing configuration and provider alternatives", () => {
  assert.deepEqual(getMissingSourcingConfiguration({}), [
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "MODEL_API_KEY",
    "FIRECRAWL_API_KEY",
    "APOLLO_API_KEY or LUSHA_API_KEY",
    "ZEROBOUNCE_API_KEY, REOON_API_KEY, or HUNTER_API_KEY",
  ]);
});

test("accepts either contact source and any supported email verifier", () => {
  assert.deepEqual(
    getMissingSourcingConfiguration({
      ...requiredConfiguration,
      LUSHA_API_KEY_2: "lusha-key",
      HUNTER_API_KEY_2: "hunter-key",
    }),
    [],
  );
});
