const GENERIC_EMAIL_LOCAL_PARTS = new Set([
  "admin",
  "billing",
  "careers",
  "contact",
  "customersuccess",
  "hello",
  "help",
  "hi",
  "hr",
  "info",
  "jobs",
  "mail",
  "marketing",
  "media",
  "office",
  "people",
  "press",
  "recruiting",
  "recruitment",
  "sales",
  "support",
  "talent",
  "team",
]);

export function isGenericEmail(email: string): boolean {
  const local = email
    .toLowerCase()
    .trim()
    .split("@")[0]
    ?.replace(/[^a-z0-9]/g, "");
  if (!local) return true;
  return (
    GENERIC_EMAIL_LOCAL_PARTS.has(local) ||
    /^(no)?reply|donotreply|notifications?|newsletter|updates?|security|privacy|legal|abuse$/.test(
      local,
    )
  );
}

export function hasFreeOfferLanguage(copy: string): boolean {
  return /\bfree\b|\bcomplimentary\b|\bno[- ]cost\b|\bwithout charge\b|\bat no charge\b/i.test(
    copy,
  );
}
