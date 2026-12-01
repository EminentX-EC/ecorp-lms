import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const temp=mkdtempSync(join(tmpdir(),"ecorp-portal-test-"));
let presentation;
try { const outfile=join(temp,"presentation.cjs");buildSync({entryPoints:["src/features/portal/presentation.ts"],bundle:true,platform:"node",format:"cjs",outfile});presentation=createRequire(import.meta.url)(outfile); }
finally { rmSync(temp,{recursive:true,force:true}); }
test("avatar uses the final two name parts, including whitespace and single names",()=>{
 assert.equal(presentation.avatarInitials("Demo Nguyễn Minh Đức"),"MĐ");
 assert.equal(presentation.avatarInitials("  Lê   Lan Anh  "),"LA");
 assert.equal(presentation.avatarInitials("Đức"),"Đ");
 assert.equal(presentation.avatarInitials("  "),"HV");
});
test("course colors follow learning path, never course level or list order",()=>{
 for(const path of ["Giao tiếp","giao tiep","communication"]) assert.equal(presentation.learningPathColor(path),"communication");
 assert.equal(presentation.learningPathColor("IELTS"),"ielts");
 assert.equal(presentation.learningPathColor("TOEIC"),"toeic");
 assert.equal(presentation.learningPathColor(null),"unknown");
});

test("teacher honorifics follow declared gender and never duplicate prefixes",()=>{
 assert.equal(presentation.teacherDisplayName("Demo GV Lan Anh","female"),"Ms. Lan Anh");
 assert.equal(presentation.teacherDisplayName("Demo GV Minh Khoa","male"),"Mr. Minh Khoa");
 assert.equal(presentation.teacherDisplayName("Ms. Lan Anh","female"),"Ms. Lan Anh");
 assert.equal(presentation.teacherDisplayName("Alex",null),"Alex");
});
