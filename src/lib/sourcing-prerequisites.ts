export function getMissingSourcingConfiguration(env: Record<string, string | undefined>): string[] {
  const missing: string[] = [];

  for (const name of [
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "MODEL_API_KEY",
    "FIRECRAWL_API_KEY",
  ]) {
    if (!env[name]) missing.push(name);
  }

  if (!env.APOLLO_API_KEY && !env.LUSHA_API_KEY && !env.LUSHA_API_KEY_2) {
    missing.push("APOLLO_API_KEY or LUSHA_API_KEY");
  }
  if (
    !env.ZEROBOUNCE_API_KEY &&
    !env.REOON_API_KEY &&
    !env.HUNTER_API_KEY &&
    !env.HUNTER_API_KEY_2
  ) {
    missing.push("ZEROBOUNCE_API_KEY, REOON_API_KEY, or HUNTER_API_KEY");
  }

  return missing;
}
