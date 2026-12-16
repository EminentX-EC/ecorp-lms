import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({entryPoints:['src/features/training/model.ts'],bundle:true,platform:'node',format:'esm',write:false});
const {coursePayload,plannedVlogs,vlogNumbers,createCoursesSchema,deleteLessonsSchema}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const course={name:'Starter',total:25,interval:3,maximum:4,policy:'standard-v1'};
const batch={id:'b684c06e-ae66-4d20-b78d-42a62f1e226c',path:'communication',courses:[course]};
test('Vlog distribution includes capped and zero schedules',()=>{assert.deepEqual(vlogNumbers(25,3,4),[3,6,9,12]);assert.deepEqual(vlogNumbers(25,0,0),[]);assert.deepEqual(vlogNumbers(25,3,0),[]);assert.deepEqual(vlogNumbers(5,3,3),[3]);});
test('course batch rejects duplicate names and impossible totals',()=>{assert(createCoursesSchema.safeParse(batch).success);assert(!createCoursesSchema.safeParse({...batch,courses:[{...course,policy:'elementary-v1'}]}).success);assert(!createCoursesSchema.safeParse({...batch,courses:[course,{...course,name:' starter '}]}).success);assert(!createCoursesSchema.safeParse({...batch,courses:[{...course,maximum:10}]}).success);assert(!createCoursesSchema.safeParse({...batch,courses:[{...course,total:0}]}).success);});

test('Lesson deletion validates course identity and a bounded nonempty selection',()=>{const version=batch.id;assert(deleteLessonsSchema.safeParse({version,numbers:[1,3]}).success);for(const input of [{version:'bad',numbers:[1]},{version,numbers:[]},{version,numbers:[0]},{version,numbers:[1.5]},{version,numbers:Array(201).fill(1)}])assert(!deleteLessonsSchema.safeParse(input).success);});

test("manual Vlogs replace periodic slots, including consecutive, removed and resized lessons", () => {
  const draft = {...course, vlogs: [2,3,7]};
  assert.deepEqual(plannedVlogs(course), [3,6,9,12]);
  assert.deepEqual(coursePayload(draft), {...draft,interval:0,maximum:0});
  assert.deepEqual(coursePayload({...draft,total:5}).vlogs,[2,3]);
  assert.deepEqual(coursePayload({...draft,vlogs:[]}).vlogs,[]);
  const manual = coursePayload(draft);
  assert(createCoursesSchema.safeParse({...batch,courses:[manual,{...course,name:"Other"}]}).success);
  for (const vlogs of [[1,1],[0],[26],[1.5],["3"]])
    assert(!createCoursesSchema.safeParse({...batch,courses:[{...manual,vlogs}]}).success);
  assert(!createCoursesSchema.safeParse({...batch,courses:[draft]}).success);
});
