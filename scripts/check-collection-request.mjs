import assert from 'node:assert/strict';
import {requestCollection} from '../worker/collection-request.js';
const realFetch=globalThis.fetch;
const card={name:'蝶之羁绊',motif:'蝶翼',shape:'三条翼脉',material:'白金色金属',palette:'浅绿珐琅',secondary:'',avoid:'珍珠与流苏'};
const payload={brief:{personalPhilosophy:'蝴蝶为主'},referenceImages:['test-reference']};
try{
 let sent;globalThis.fetch=async(_,init)=>{sent=JSON.parse(init.body);return new Response(JSON.stringify({collection:card}));};
 assert.deepEqual((await requestCollection(payload,null,100)).collection,card);assert.deepEqual(sent,payload);
 for(const invalid of [{},{collection:{}},{collection:{...card,palette:''}},{collection:{...card,material:[]}}]){
  globalThis.fetch=async()=>new Response(JSON.stringify(invalid));await assert.rejects(requestCollection(payload,null,100),/未返回完整|格式异常/);
 }
 globalThis.fetch=async()=>new Response(JSON.stringify({error:'DeepSeek 服务暂不可用（HTTP 503）'}),{status:502});await assert.rejects(requestCollection(payload,null,100),/HTTP 503/);
 globalThis.fetch=()=>new Promise(()=>{});await assert.rejects(requestCollection(payload,null,10),/超时/);
 const controller=new AbortController();const canceled=requestCollection(payload,controller.signal,100);controller.abort();await assert.rejects(canceled,/取消/);
 globalThis.fetch=async()=>({ok:true,json:()=>new Promise(()=>{})});await assert.rejects(requestCollection(payload,null,10),/超时/);
 globalThis.fetch=async()=>new Response('not-json');await assert.rejects(requestCollection(payload,null,100),/没有返回有效结果/);
 globalThis.fetch=async()=>new Response('<html>Gateway Timeout</html>',{status:504});await assert.rejects(requestCollection(payload,null,100),/超时/);
 globalThis.fetch=async()=>new Response('',{status:413});await assert.rejects(requestCollection(payload,null,100),/过大/);
 assert.deepEqual(payload,{brief:{personalPhilosophy:'蝴蝶为主'},referenceImages:['test-reference']});
}finally{globalThis.fetch=realFetch;}
console.log('Collection success schema, empty/partial responses, upstream failures, fetch/body deadlines, cancellation and input preservation passed. No model calls.');
