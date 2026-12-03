import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({entryPoints:['src/features/notices/actions.ts'],bundle:true,platform:'node',format:'esm',write:false,plugins:[{name:'notice-mock',setup(b){
 b.onResolve({filter:/^@\/lib\/data$|^next\/cache$/},a=>({path:a.path,namespace:'notice-mock'}));
 b.onLoad({filter:/.*/,namespace:'notice-mock'},a=>({contents:a.path==='next/cache'?'export function revalidatePath(p){globalThis.__notice.paths.push(p)}':'export async function authenticated(){return globalThis.__notice.viewer}',loader:'js'}));
}}]});
const {sendClassNotice}=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
const cid='30000000-0000-4000-8000-000000000001',uid='00000000-0000-4000-8000-000000000001',nonce='90000000-0000-4000-8000-000000000001';
function form(){const f=new FormData();f.set('title',' Notice ');f.set('body',' Body ');f.set('nonce',nonce);return f;}
function setup(error=null,existing=null){const state={paths:[],inserts:[],viewer:{user:{id:uid},db:{from:()=>({insert:async(row)=>{state.inserts.push(row);return {error}},select:()=>({eq:()=>({maybeSingle:async()=>({data:existing})})})})}}};globalThis.__notice=state;return state;}
test('invalid notices never write or revalidate',async()=>{const x=setup(),f=form();f.set('title',' ');assert((await sendClassNotice(cid,f)).error);assert.equal(x.inserts.length,0);assert.equal(x.paths.length,0);});
test('send trims content and only submits allowed fields; refreshes both roles',async()=>{const x=setup();assert((await sendClassNotice(cid,form())).success);assert.deepEqual(x.inserts,[{id:nonce,class_id:cid,title:'Notice',body:'Body'}]);assert(x.paths.includes('/'));assert(x.paths.includes('/notifications'));assert(x.paths.includes('/teacher/notifications'));});
test('permission failures do not report success',async()=>{const x=setup({code:'42501'});assert((await sendClassNotice(cid,form())).error);assert.equal(x.paths.length,0);});
test('retry accepted only for same actor, class and content',async()=>{let x=setup({code:'23505'},{author_id:uid,class_id:cid,title:'Notice',body:'Body'});assert((await sendClassNotice(cid,form())).success);x=setup({code:'23505'},{author_id:'other',class_id:cid,title:'Notice',body:'Body'});assert((await sendClassNotice(cid,form())).error);assert.equal(x.paths.length,0);});
