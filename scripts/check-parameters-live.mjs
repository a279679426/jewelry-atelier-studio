// Explicit live verification; uses the owner's configured services. Not run by npm test.
import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {readConfig} from './local-config.mjs';
import {modelService} from './model-service.mjs';
import {publicResponse} from './public-response.mjs';
const config=await readConfig(),origin='http://localhost:4318';
const brief={mode:'单款',categories:['耳饰'],personalPhilosophy:'以两片相互环抱的蝶翼表达情感与连接，主题不是完整的丝带蝴蝶结。',style:'舒展蝶翼轮廓，主次清楚，不堆叠装饰',designParameters:{metal:['gold18y'],mainStone:['diamond'],cut:['round'],setting:['bezel'],element:['butterfly'],aesthetic:['restrained'],structure:['cross','posts','support']},useLens:false};
const stages=[];
async function call(path,body){const start=Date.now();console.log('Testing',path);const response=await publicResponse(await modelService(new Request(origin+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}),config),config);const data=await response.json();const stage={path,status:response.status,seconds:(Date.now()-start)/1000,error:data.error||null};stages.push(stage);console.log(JSON.stringify(stage));assert.equal(response.status,200,data.error);return data;}
const interpretation=await call('/api/interpret',{brief});assert.ok(interpretation.interpretation.form);
const generated=await call('/api/generate',{prompt:JSON.stringify({designerBrief:brief,output:'One complete pair of photorealistic fine jewelry earrings, white studio background, visible fastenings, clear bezel settings and plausible metal supports. No text or logos.'}),designParameters:brief.designParameters,resolution:'4K'});
assert.equal(generated.width,4096);assert.equal(generated.height,4096);assert.equal(generated.resolutionVerified,true);
const directory=new URL('../验证输出/',import.meta.url);await mkdir(directory,{recursive:true});
const extension=generated.image.startsWith('data:image/jpeg')?'jpg':generated.image.startsWith('data:image/png')?'png':'webp';
const output='参数与4K实测.'+extension;await writeFile(new URL(output,directory),Buffer.from(generated.image.split(',')[1],'base64'));
await writeFile(new URL('参数与4K实测报告.json',directory),JSON.stringify({testedAt:new Date().toISOString(),stages,interpretation:interpretation.interpretation,brief,width:generated.width,height:generated.height,resolutionVerified:generated.resolutionVerified,output},null,2));
console.log('PASS: actual 4096 × 4096 output saved; not upscaled.');
