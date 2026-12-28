import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import worker from '../worker/index.js';

const origin='https://example.test';
const page=await worker.fetch(new Request(origin),{});
assert.equal(page.status,200);
const html=await page.text();
new Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert.ok(html.includes('主题与自己的设计理念'));
assert.match(html,/useLens:\s*false,\s*useExplore:\s*false/);
assert.ok(html.includes('进入设计出图'));
assert.ok(html.includes('Suzanne Belperron'));
assert.equal((await worker.fetch(new Request(origin+'/api/status'),{})).status,200);
assert.deepEqual(await (await worker.fetch(new Request(origin+'/api/status'),{})).json(),{connected:false});
const request=body=>new Request(origin+'/api/generate',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
assert.equal((await worker.fetch(request({prompt:'Original jewelry product'}),{})).status,503);
assert.equal((await worker.fetch(new Request(origin+'/api/generate',{method:'POST',body:'{}'}),{})).status,403);
assert.equal((await worker.fetch(request({prompt:''}),{OPENAI_API_KEY:'test-only-placeholder'})).status,400);

const realFetch=globalThis.fetch;
const calls=[];
globalThis.fetch=async(url,init)=>{
 calls.push({url,init});
 return new Response(JSON.stringify({data:[{b64_json:'/9j/2Q=='}]}),{headers:{'content-type':'application/json'}});
};
try{
 const result=await worker.fetch(request({prompt:'Original commercial ring'}),{OPENAI_API_KEY:'test-only-placeholder'});
 assert.equal(result.status,200);
 assert.equal((await result.json()).image,'data:image/jpeg;base64,/9j/2Q==');
 assert.ok(calls[0].url.endsWith('/images/generations'));
 assert.equal(JSON.parse(calls[0].init.body).output_format,'jpeg');
 const edit=await worker.fetch(request({prompt:'Refine this original ring',reference:'data:image/jpeg;base64,/9j/2Q=='}),{OPENAI_API_KEY:'test-only-placeholder'});
 assert.equal(edit.status,200);
 assert.ok(calls[1].url.endsWith('/images/edits'));
 assert.ok(calls[1].init.body instanceof FormData);
 assert.equal(calls[1].init.body.get('image').type,'image/jpeg');
 globalThis.fetch=async()=>new Response('{}',{status:429,headers:{'content-type':'application/json'}});
 const limited=await worker.fetch(request({prompt:'Original commercial ring'}),{OPENAI_API_KEY:'test-only-placeholder'});
 assert.equal(limited.status,502);
 assert.match((await limited.json()).error,/额度或速率/);
}finally{globalThis.fetch=realFetch;}
console.log('Page script, unavailable-service handling, generation and reference-edit request routing passed. Live paid model call not tested.');
