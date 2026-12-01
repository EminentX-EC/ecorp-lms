import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const output=await build({entryPoints:['src/features/teaching/profile-totals.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {teachingTotals}=await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
test('lifetime totals include ended classes, deduplicate students and exclude other classes',()=>{
 assert.deepEqual(teachingTotals([{id:'current',ended:false},{id:'ended',ended:true}],[{class_id:'current',student_id:'one'},{class_id:'ended',student_id:'one'},{class_id:'ended',student_id:'two'},{class_id:'other',student_id:'three'}]),{classes:2,current:1,ended:1,students:2});
 assert.deepEqual(teachingTotals([],[]),{classes:0,current:0,ended:0,students:0});
});
