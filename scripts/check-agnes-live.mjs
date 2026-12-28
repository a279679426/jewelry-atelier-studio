// Explicit live verification: makes real requests to the configured Agnes services.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {readConfig} from './local-config.mjs';
import {modelService,systemHTTPS} from './model-service.mjs';
const saved=await readConfig();
const config={...saved,AGNES_TEXT_MODEL:'agnes-3.0-flash',DEEPSEEK_API_KEY:'',DEEPSEEK_API_URL:'https://must-not-call.invalid',DEEPSEEK_MODEL:'must-not-call'};
const source=await readFile(process.argv[2]||new URL('../assets/earrings-signature.jpg',import.meta.url));
assert.ok(source[0]===255&&source[1]===216&&source.length<2900000,'Provide a local JPEG under 2.9 MB.');
await mkdir(new URL('../验证输出/',import.meta.url),{recursive:true});
const image='data:image/jpeg;base64,'+source.toString('base64');
const brief={mode:'系列',categories:['项链','耳饰','戒指','胸针'],personalPhilosophy:'以蝴蝶的蝶翼为主衍生四款同系列，连接与环抱表达情感与羁绊。',style:'共用同一弧边蝶翼轮廓与三条翼脉，主次清晰，不堆叠装饰。',material:'白金色金属',stone:'浅绿珐琅与少量无色钻石',avoid:'不要参考图片中的完整丝带结、珍珠、流苏和花朵；参考图只借鉴镶口、连接与金属质感。',useLens:false};
const originalFetch=globalThis.fetch,requests=[],stages=[];
globalThis.fetch=async(url,options={})=>{
 const target=new URL(url);assert.ok(!/deepseek|must-not-call/.test(target.hostname),'Unexpected non-Agnes model request');
 let body;try{body=JSON.parse(options.body);}catch{}
 if(body?.model){assert.ok(['agnes-3.0-flash','agnes-image-2.5-flash'].includes(body.model));assert.equal(target.origin,new URL(saved.AGNES_IMAGE_API_URL||'https://api.agnes-ai.cn').origin);requests.push({endpoint:target.origin+target.pathname,model:body.model,imageInputs:Array.isArray(body.messages?.[1]?.content)?body.messages[1].content.filter(x=>x.type==='image_url').length:0});}
 return systemHTTPS(url,options);
};
const call=async(path,body)=>{
 console.log('Live stage:',path);
 const response=await modelService(new Request('http://localhost:4318'+path,{method:'POST',headers:{origin:'http://localhost:4318','content-type':'application/json'},body:JSON.stringify(body)}),config);
 const data=await response.json();stages.push({path,status:response.status,provider:data.provider,textProvider:data.textProvider,error:data.error});
 await writeFile(new URL('../验证输出/Agnes3.0链路_调用进度.json',import.meta.url),JSON.stringify({deepseekKeyProvided:false,requests,stages},null,2));
 console.log(path,'HTTP',response.status,data.error||'OK');assert.equal(response.status,200,data.error);return data;
};
try{
 const status=await modelService(new Request('http://localhost:4318/api/status'),config);assert.equal((await status.json()).deepseekEnabled,false);
 const card=await call('/api/collection',{brief});assert.equal(card.provider,'Agnes');
 const plan=await call('/api/directions',{brief,count:4,collection:card.collection,collectionConfirmed:true,referenceImages:[image]});assert.equal(plan.directions.length,4);assert.equal(plan.provider,'Agnes');
 const chosen=plan.directions.find(x=>x[4]==='耳饰')||plan.directions[0];
 const generated=await call('/api/generate',{prompt:JSON.stringify({designerBrief:brief,category:chosen[4],selectedConcept:chosen}),collection:card.collection,collectionConfirmed:true,referenceImages:[image]});assert.equal(generated.textProvider,'Agnes');
 const ext=generated.image.startsWith('data:image/jpeg')?'jpg':generated.image.startsWith('data:image/webp')?'webp':'png';
 const output='Agnes3.0链路_实测.'+ext;await writeFile(new URL('../验证输出/'+output,import.meta.url),Buffer.from(generated.image.split(',')[1],'base64'));
 await writeFile(new URL('../验证输出/Agnes3.0链路_实测报告.json',import.meta.url),JSON.stringify({deepseekKeyProvided:false,requests,stages,collection:card.collection,directions:plan.directions,referenceAnalysis:generated.referenceAnalysis,prompt:generated.prompt,output},null,2));
 console.log('PASS: all model calls used Agnes with no DeepSeek key. Output:',output);
}finally{globalThis.fetch=originalFetch;}
