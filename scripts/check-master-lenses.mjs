import assert from 'node:assert/strict';
import vm from 'node:vm';
import {masters} from '../worker/index.js';
import {studioApp} from '../worker/studio-client.js';
import {requestCollection} from '../worker/collection-request.js';
import {galleryBatches} from '../worker/gallery-batches.js';
assert.equal(masters.length,8);assert.equal(masters.filter(m=>m.portrait).length,8);assert.ok(masters.find(m=>m.id==='jar').portrait.credit.includes('学习参考'));
for(const m of masters.filter(m=>m.portrait)){assert.ok(m.portrait.image.startsWith('https://'));assert.ok(m.portrait.source.startsWith('https://'));assert.ok(m.portrait.credit);}
const storage=new Map([['atelier-v2',JSON.stringify({page:'lens',theme:'测试',useLens:true})]]),nodes=new Map(),events={};
const node=()=>({innerHTML:'',textContent:'',setAttribute(){},remove(){}});
const context=vm.createContext({document:{querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s);},createElement:node,body:{append(){}},addEventListener(k,cb){events[k]=cb;}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},indexedDB:{open:()=>({})},window:{addEventListener(){},scrollTo(){}},fetch:async()=>new Response(JSON.stringify({textConnected:true,imageConnected:true})),JSON,Date,Intl,console,AbortController,setTimeout:(...a)=>setTimeout(...a).unref(),clearTimeout,setInterval,clearInterval});
vm.runInContext('('+studioApp.toString()+')('+JSON.stringify(masters)+','+requestCollection.toString()+','+galleryBatches.toString()+');',context);
const html=nodes.get('.main').innerHTML;assert.equal((html.match(/aria-label="理念线条示意，非大师原作"/g)||[]).length,8);assert.equal((html.match(/<img data-portrait /g)||[]).length,8);assert.ok(html.includes('原始摄影者未注明'));assert.ok(html.includes('肖像来源'));assert.ok(html.includes('不代表本人参与或背书'));assert.ok(!html.includes('class="lens on"'));
const click=dataset=>events.click({target:{closest:()=>({disabled:false,dataset})}});
await click({primary:'peretti'});assert.equal(JSON.parse(storage.get('atelier-v2')).primary,'peretti');
await click({action:'skip-lens'});const saved=JSON.parse(storage.get('atelier-v2'));assert.equal(saved.useLens,false);assert.equal(saved.primary,null);assert.equal(saved.page,'understand');
const label={textContent:''},image={hidden:false,matches:()=>true,parentElement:{querySelector:()=>label}};events.error({target:image});assert.equal(image.hidden,true);assert.equal(label.textContent,'肖像暂未加载');
console.log('PASS: eight line illustrations and credited portrait records, press photo learning-use note, no auto-selected master, selection/skip and failed-image fallback. No model calls.');
