import {test} from "node:test";
import assert from "node:assert/strict";
import {minhDucDemo} from "../src/features/portal/student-demo.ts";
const account="hv1.ecorp.demo@example.com";
const friday=Date.parse("2026-12-18T17:30:00+07:00");
test("student dashboard fixture is isolated to Minh Đức in S12049",()=>{
  assert.equal(minhDucDemo("hv2.ecorp.demo@example.com","S12049",friday),null);
  assert.equal(minhDucDemo(account,"S12050",friday),null);
  const data=minhDucDemo(account,"S12049",friday);
  assert.equal(data.result.lessons.length,8);
  assert.equal(data.failed[0].number,6);
  assert.equal(data.done+data.failed.length+data.pending.length,data.total);
  assert.equal(data.pending.length,6);
  assert.equal(data.stats.missed,1);
  assert.equal(data.next.starts_at,"2026-12-21T10:30:00.000Z");
  assert.equal(data.result.overall,null);
});
