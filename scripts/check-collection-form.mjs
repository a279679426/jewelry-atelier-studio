import assert from 'node:assert/strict';
import vm from 'node:vm';
import {studioApp} from '../worker/studio-client.js';
import {requestCollection} from '../worker/collection-request.js';
import {galleryBatches} from '../worker/gallery-batches.js';
const card={name:'原有手填系列',motif:'蝶翼',shape:'三条翼脉',material:'白金色',palette:'浅绿',secondary:'',avoid:'流苏'};
const updated={...card,name:'模型整理的新系列',shape:'同一弧边蝶翼与三条脉纹'};
const storage=new Map([['atelier-v2',JSON.stringify({page:'collection',mode:'系列',theme:'以蝴蝶为主',count:4,categories:['耳饰'],collection:card})]]);
const listeners={},nodes=new Map();let behavior='success';
const node=()=>({innerHTML:'',textContent:'',setAttribute(){},remove(){}});
const context=vm.createContext({
 document:{querySelector(selector){if(!nodes.has(selector))nodes.set(selector,node());return nodes.get(selector);},createElement:node,body:{append(){}},addEventListener(name,callback){listeners[name]=callback;}},
 localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},
 indexedDB:{open:()=>({})},window:{addEventListener(){},scrollTo(){}},
 AbortController,Date,JSON,console,
 setTimeout:(...args)=>setTimeout(...args).unref(),clearTimeout,
 setInterval:(...args)=>setInterval(...args).unref(),clearInterval,
 fetch:async url=>{
  if(url==='/api/status')return new Response(JSON.stringify({textConnected:true,imageConnected:true}));
  if(behavior==='stall')return new Promise(()=>{});
  if(behavior==='empty')return new Response('{}');
  if(behavior==='failure')return new Response(JSON.stringify({error:'DeepSeek 模型响应超时'}),{status:502});
  return new Response(JSON.stringify({collection:updated}));
 }
});
vm.runInContext('('+studioApp.toString()+')([], '+requestCollection.toString()+', '+galleryBatches.toString()+');',context);
const click=action=>listeners.click({target:{closest:()=>({disabled:false,dataset:{action}})}});
await click('draft-collection');
let state=JSON.parse(storage.get('atelier-v2'));assert.deepEqual(state.collection,updated);assert.equal(state.collectionNotice.kind,'success');assert.ok(nodes.get('.main').innerHTML.includes(updated.name));
for(const failure of ['failure','empty']){behavior=failure;await click('draft-collection');state=JSON.parse(storage.get('atelier-v2'));assert.deepEqual(state.collection,updated);assert.equal(state.collectionNotice.kind,'error');assert.ok(nodes.get('.main').innerHTML.includes('本次整理未成功'));assert.ok(!nodes.get('.main').innerHTML.includes('正在整理系列设定…'));}
behavior='stall';const pending=click('draft-collection');await click('cancel-collection');await pending;state=JSON.parse(storage.get('atelier-v2'));assert.deepEqual(state.collection,updated);assert.match(state.collectionNotice.message,/取消/);
console.log('Full client form: successful result fills fields; failed/empty results preserve existing fields with persistent error; cancel releases loading. No model calls.');
