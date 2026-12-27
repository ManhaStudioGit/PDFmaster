import assert from "node:assert/strict";
import { test } from "node:test";
import { activityTable, addUse, lastDays, lastMonths, usesByTool } from "../app/lib/activity.ts";

test("Uses are counted by day and by tool", () => {
  let activity = addUse({ "2025-01-01": { "/old": 9 }, "2026-11-30": { "/merge": 2 } }, "2026-12-27", "/merge");
  activity = addUse(addUse(activity, "2026-12-27", "/split"), "2026-12-27", "/merge");
  assert.deepEqual(activity, { "2026-11-30": { "/merge": 2 }, "2026-12-27": { "/merge": 2, "/split": 1 } });
  assert.deepEqual(lastDays(activity, "2026-12-27", 2), [{ key: "2026-12-26", total: 0 }, { key: "2026-12-27", total: 3 }]);
  assert.deepEqual(usesByTool(activity), [{ href: "/merge", total: 4, last: "2026-12-27" }, { href: "/split", total: 1, last: "2026-12-27" }]);
  assert.equal(activityTable(activity, (href) => href.slice(1)), "Day,Tool,Files saved\r\n2026-11-30,\"merge\",2\r\n2026-12-27,\"merge\",2\r\n2026-12-27,\"split\",1");
});

test("Months go back over the new year", () => {
  assert.deepEqual(lastMonths({ "2025-12-31": { "/merge": 1 } }, "2026-01-31", 3), [
    { key: "2025-11", total: 0 }, { key: "2025-12", total: 1 }, { key: "2026-01", total: 0 },
  ]);
});
