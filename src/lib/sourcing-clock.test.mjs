import assert from "node:assert/strict";
import test from "node:test";
import { getLocalDateTime } from "./sourcing-clock.ts";

test("keeps the morning run at 9 AM across time zones and daylight-saving changes", () => {
  assert.deepEqual(getLocalDateTime(Date.parse("2026-07-12T16:00:00Z"), "America/Los_Angeles"), {
    date: "2026-07-12",
    hour: 9,
    minute: 0,
  });
  assert.deepEqual(getLocalDateTime(Date.parse("2026-12-02T17:00:00Z"), "America/Los_Angeles"), {
    date: "2026-12-02",
    hour: 9,
    minute: 0,
  });
  assert.deepEqual(getLocalDateTime(Date.parse("2026-12-02T03:15:00Z"), "Asia/Kathmandu"), {
    date: "2026-12-02",
    hour: 9,
    minute: 0,
  });
  assert.equal(
    getLocalDateTime(Date.parse("2026-12-02T17:15:00Z"), "America/Los_Angeles").minute,
    15,
  );
});
