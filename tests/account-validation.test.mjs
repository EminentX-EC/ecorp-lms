import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const compiled=await build({entryPoints:['src/features/account/avatar.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const {ownAvatarPath,isWebp,passwordIssue}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
test('avatar paths cannot reference another account, external URL or traversal',()=>{
 const id='e1000000-0000-4000-8000-000000000001',path=`${id}/e2000000-0000-4000-8000-000000000001.webp`;
 assert.equal(ownAvatarPath(id,path),path);
 for(const p of [null,'https://example.com/a.webp',path.replace(id,'e1000000-0000-4000-8000-000000000002'),`${id}/../a.webp`,`${path}?x=1`])assert.equal(ownAvatarPath(id,p),null);
});
test('server rejects non-WebP signatures',()=>{
 assert.equal(isWebp(new TextEncoder().encode('RIFF0000WEBPVP8 abcde')),true);
 assert.equal(isWebp(new TextEncoder().encode('<svg onload=alert(1)>')),false);
});
test('password validation rejects mismatch, reuse, short and oversized UTF-8 input',()=>{
 assert.equal(passwordIssue('OldPass1!','NewPass2!','NewPass2!'),null);
 for(const args of [['','NewPass2!','NewPass2!'],['OldPass1!','NewPass2!','wrong'],['OldPass1!','OldPass1!','OldPass1!'],['OldPass1!','short','short'],['OldPass1!','ệ'.repeat(25),'ệ'.repeat(25)]])assert(passwordIssue(...args));
});
