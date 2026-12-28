import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,stat,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readConfig,saveConfig,publicConfig} from './local-config.mjs';
const directory=await mkdtemp(join(tmpdir(),'jewelry-model-config-'));
const path=join(directory,'.env.local');
const initial='# Preserve this comment\nDEEPSEEK_API_KEY=fake-text-private\nAGNES_API_KEY=fake-image-private\nDEEPSEEK_API_URL=https://api.deepseek.com/chat/completions\nAGNES_IMAGE_API_URL=https://apihub.agnes-ai.com/v1/images/generations\nUNKNOWN_SETTING=keep-me\n';
try{
 await writeFile(path,initial,{mode:0o600});
 const payload={text:{url:'https://apihub.agnes-ai.com/v1/chat/completions',model:'agnes-3.0-flash',key:''},image:{url:'https://apihub.agnes-ai.com/v1/images/generations',model:'agnes-image-2.5-flash',key:''}};
 const response=await saveConfig(payload,path);
 assert.equal(response.text.keyConfigured,true);assert.equal(response.image.keyConfigured,true);assert.ok(!JSON.stringify(response).includes('fake-'));
 const config=await readConfig(path);assert.equal(config.DEEPSEEK_API_KEY,'fake-text-private');assert.equal(config.AGNES_API_KEY,'fake-image-private');assert.equal(config.UNKNOWN_SETTING,'keep-me');
 assert.ok((await readFile(path,'utf8')).includes('# Preserve this comment'));if(process.platform!=='win32')assert.equal((await stat(path)).mode&0o777,0o600);
 await saveConfig({...payload,text:{...payload.text,key:'fake-agnes-replaced'}},path);assert.equal((await readConfig(path)).AGNES_API_KEY,'fake-agnes-replaced');assert.equal((await readConfig(path)).DEEPSEEK_API_KEY,'fake-text-private');
 assert.equal((await readConfig(path)).AGNES_TEXT_MODEL,'agnes-3.0-flash');
 await assert.rejects(()=>saveConfig({...payload,text:{...payload.text,key:'fake-first'},image:{...payload.image,key:'fake-second'}},path),/相同的 Agnes key/);
 await assert.rejects(()=>saveConfig({...payload,text:{...payload.text,url:'https://different.example/chat/completions',key:'fake-new'}},path),/接口域名必须一致/);
 await assert.rejects(()=>saveConfig({...payload,text:{...payload.text,url:'https://different.example/chat/completions'}},path),/更换接口域名/);
 await assert.rejects(()=>saveConfig({...payload,image:{...payload.image,url:'http://example.test'}},path),/HTTPS/);
 const publicData=publicConfig(await readConfig(path));assert.deepEqual(Object.keys(publicData.text).sort(),['keyConfigured','model','url']);
 console.log('Model config save, blank-key preservation, secret-free response, comments, permissions and endpoint validation passed using fake keys only.');
}finally{await unlink(path);await rmdir(directory);}
