import test from "node:test";
import assert from "node:assert/strict";
import { getHomeBannerTime } from "../src/features/demo/home-banner-time.ts";
test("greeting switches at Vietnamese morning, noon and evening boundaries", () => {
  for (const [instant, period] of [
    ["2026-11-09T21:59:00Z", "evening"],
    ["2026-11-09T22:00:00Z", "morning"],
    ["2026-11-10T03:59:00Z", "morning"],
    ["2026-11-10T04:00:00Z", "noon"],
    ["2026-11-10T06:59:00Z", "noon"],
    ["2026-11-10T07:00:00Z", "afternoon"],
    ["2026-11-10T10:59:00Z", "afternoon"],
    ["2026-11-10T11:00:00Z", "evening"],
  ])
    assert.equal(getHomeBannerTime(new Date(instant)).period, period, instant);
});
test("banner date follows Vietnam midnight rather than host/browser timezone", () => {
  const before = getHomeBannerTime(new Date("2026-11-10T16:59:00Z"));
  const after = getHomeBannerTime(new Date("2026-11-10T17:00:00Z"));
  assert.equal(before.dateTime, "2026-11-10");
  assert.match(before.dateLabel, /10\/11\/2026/);
  assert.equal(after.dateTime, "2026-11-11");
  assert.match(after.dateLabel, /11\/11\/2026/);
  assert.equal(after.greeting, "Xin chào buổi tối,");
});
test("Vietnamese greeting includes the time of day", () => {
  for (const [hour, label] of [
    ["08", "sáng"],
    ["12", "trưa"],
    ["16", "chiều"],
    ["21", "tối"],
  ]) {
    assert.equal(
      getHomeBannerTime(new Date(`2026-11-10T${hour}:00:00+07:00`)).greeting,
      `Xin chào buổi ${label},`,
    );
  }
});
