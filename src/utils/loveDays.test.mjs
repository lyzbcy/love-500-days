import { test } from "node:test";
import assert from "node:assert/strict";
import { daysTogether, isAnniversary } from "./loveDays.js";

test("2025-04-10 是第 1 天（次日起算）", () => {
  assert.equal(daysTogether(new Date("2025-04-10T00:00:00+08:00")), 1);
});
test("2025-04-09 当天是第 0 天", () => {
  assert.equal(daysTogether(new Date("2025-04-09T00:00:00+08:00")), 0);
});
test("满 500 天时 isAnniversary 为 true（2025-04-09 + 500 天 = 2026-08-22）", () => {
  assert.equal(isAnniversary(new Date("2026-08-22T00:00:00+08:00")), true);
});
test("未满 500 天时 isAnniversary 为 false", () => {
  assert.equal(isAnniversary(new Date("2026-08-21T00:00:00+08:00")), false);
});
test("超过 500 天后 isAnniversary 为 false（彩蛋不永久显示）", () => {
  assert.equal(isAnniversary(new Date("2026-08-23T00:00:00+08:00")), false);
});
