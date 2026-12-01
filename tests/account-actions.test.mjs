import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const compiled=await build({entryPoints:['src/features/account/actions.ts'],bundle:true,write:false,platform:'node',format:'esm',plugins:[{name:'mock-account-clients',setup(b){
 b.onResolve({filter:/^(@supabase\/supabase-js|@\/lib\/supabase\/(server|config))$/},a=>({path:a.path,namespace:'account-mock'}));
 b.onLoad({filter:/.*/,namespace:'account-mock'},a=>({contents:a.path.endsWith('/server')?'export async function createClient(){return globalThis.__account.db}':a.path.endsWith('/config')?'export function getSupabaseConfig(){return {url:"https://example.invalid",publishableKey:"public-test"}}':'export function createClient(){return globalThis.__account.verifier}',loader:'js'}));
}}]});
const {saveAvatar,changePassword,readAccountAvatar}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
function setup(options={}) {
 const calls=[];const id='e1000000-0000-4000-8000-000000000001',old=`${id}/e2000000-0000-4000-8000-000000000001.webp`;
 const user={id,email:'owner@example.invalid',user_metadata:{avatar_path:old}};
 const bucket={upload:async(path)=>{calls.push(['upload',path]);return {error:options.uploadError}},remove:async(paths)=>{calls.push(['remove',...paths]);return {}},createSignedUrl:async(path,ttl)=>{calls.push(['signed',path,ttl]);return options.signError?{error:true}:{data:{signedUrl:'https://example.invalid/private-signed'}}}};
 globalThis.__account={db:{auth:{getUser:async()=>({data:{user:options.anonymous?null:user}}),updateUser:async(args)=>{calls.push(['update',args]);return {error:options.updateError}}},storage:{from:()=>bucket}},verifier:{auth:{signInWithPassword:async(args)=>{calls.push(['verify',args]);return options.badPassword?{error:{status:400}}:{data:{user}}},signOut:async(args)=>{calls.push(['signout',args]);return {}}}}};
 return {calls,id,old};
}
function imageForm(){const f=new FormData();f.set('avatar',new File([new TextEncoder().encode('RIFF0000WEBPVP8 abcde')],'avatar.webp',{type:'image/webp'}));return f;}
function passwordForm(){const f=new FormData();f.set('current','OldPass1!');f.set('password','NewPass2!');f.set('confirmation','NewPass2!');f.set('email','someone-else@example.invalid');return f;}
test('avatar requires authentication and rejects invalid content before storage',async()=>{
 let x=setup({anonymous:true});assert((await saveAvatar(imageForm())).error);assert.equal(x.calls.length,0);
 x=setup();const f=new FormData();f.set('avatar',new File(['<svg/>'],'x.webp',{type:'image/webp'}));assert((await saveAvatar(f)).error);assert.equal(x.calls.length,0);
});
test('avatar success signs owner file, persists metadata then removes previous image',async()=>{
 const x=setup();assert((await saveAvatar(imageForm())).url);const upload=x.calls.find(c=>c[0]==='upload')[1];assert(upload.startsWith(x.id+'/'));assert.notEqual(upload,x.old);
 assert.deepEqual(x.calls.find(c=>c[0]==='update')[1],{data:{avatar_path:upload}});assert.deepEqual(x.calls.at(-1),['remove',x.old]);
});
test('metadata or signing failure removes new upload and preserves previous avatar',async()=>{
 for(const options of [{updateError:{code:'failure'}},{signError:true}]){const x=setup(options);assert((await saveAvatar(imageForm())).error);assert.equal(x.calls.filter(c=>c[0]==='remove').length,1);assert.notEqual(x.calls.at(-1)[1],x.old);}
});
test('wrong old password cannot update Auth',async()=>{
 const x=setup({badPassword:true});assert((await changePassword(passwordForm())).error);assert(!x.calls.some(c=>c[0]==='update'));
});
test('password change uses authenticated email, passes old password and closes isolated session',async()=>{
 const x=setup();assert((await changePassword(passwordForm())).success);
 assert.equal(x.calls.find(c=>c[0]==='verify')[1].email,'owner@example.invalid');assert.deepEqual(x.calls.find(c=>c[0]==='update')[1],{password:'NewPass2!',current_password:'OldPass1!'});assert.deepEqual(x.calls.at(-1),['signout',{scope:'local'}]);
});
test('Auth failure still closes isolated verification session',async()=>{
 const x=setup({updateError:{code:'weak_password'}});assert((await changePassword(passwordForm())).error);assert.deepEqual(x.calls.at(-1),['signout',{scope:'local'}]);
});
test('renewal signs only current user metadata path',async()=>{const x=setup();assert(await readAccountAvatar());assert.deepEqual(x.calls,[['signed',x.old,3600]]);});
