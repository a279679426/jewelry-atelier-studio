import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {modelService} from './model-service.mjs';
import {publicData,publicResponse} from './public-response.mjs';
const config={AGNES_API_KEY:'private-test-key',AGNES_TEXT_MODEL:'agnes-3.0-flash',AGNES_IMAGE_MODEL:'agnes-image-2.5-flash',AGNES_TEXT_API_URL:'https://apihub.agnes-ai.com/v1/chat/completions'};
const forbidden=/agnes|deepseek|private-test-key|apihub|(?:text|image)Model|(?:text|image)Provider/i;
const clean=value=>assert.ok(!forbidden.test(typeof value==='string'?value:JSON.stringify(value)),'Public output contains internal identity');
const html=await (await worker.fetch(new Request('http://localhost/'),{})).text();clean(html);assert.ok(!html.includes('id="models-dialog"'));assert.ok(!html.includes('/api/config'));
clean(publicData({prompt:'data:image/fake private-test-key AGNES'},config));
const nested=publicData({model:config.AGNES_TEXT_MODEL,textProvider:'Agnes',settings:{collectionProvider:'Agnes',textModel:config.AGNES_TEXT_MODEL},error:'Agnes '+config.AGNES_TEXT_MODEL+' failed at '+config.AGNES_TEXT_API_URL+' '+config.AGNES_API_KEY},config);clean(nested);assert.equal(nested.settings.textModel,undefined);
const card={name:'蝶翼',motif:'蝶翼',shape:'三条翼脉',material:'金属',palette:'浅绿',secondary:'',avoid:''};
const original=globalThis.fetch;let answer='card',failure=false;
globalThis.fetch=async(url)=>{
 if(failure)return new Response('{}',{status:401});
 if(String(url).endsWith('/images/generations'))return new Response(JSON.stringify({data:[{b64_json:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg=='}]}));
 const content=answer==='card'?JSON.stringify({collection:card}):answer==='plan'?JSON.stringify({directions:[{name:'蝶翼耳饰',category:'耳饰',structure:'翼片与耳针连接',meaning:'羁绊',risk:'检查连接'}]}):'Create butterfly jewelry. Agnes '+config.AGNES_TEXT_MODEL;
 return new Response(JSON.stringify({choices:[{message:{content},finish_reason:'stop'}]}));
};
const call=async(path,body)=>{
 const request=new Request('https://jwel.hxd.red'+path,{method:'POST',headers:{origin:'https://jwel.hxd.red','content-type':'application/json'},body:JSON.stringify(body)});
 const response=await publicResponse(await modelService(request,config),config);const data=await response.json();clean(data);return {status:response.status,data};
};
try{
 assert.equal((await call('/api/collection',{brief:{theme:'蝶翼'}})).status,200);
 answer='plan';assert.equal((await call('/api/directions',{brief:{category:'耳饰'},count:1})).status,200);
 answer='image';const image=await call('/api/generate',{prompt:'Original butterfly jewelry design'});assert.equal(image.status,200);assert.ok(image.data.image.startsWith('data:image/'));
 failure=true;const error=await call('/api/collection',{brief:{theme:'蝶翼'}});assert.equal(error.status,502);clean(error.data.error);
 console.log('PASS: public page/source, nested metadata, collection/planning/image success responses and upstream failures contain no internal model or provider identity. Image payload preserved. Mocked services only.');
}finally{globalThis.fetch=original;}
