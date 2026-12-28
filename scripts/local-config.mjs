import {readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {agnesTextConfig} from './agnes-config.mjs';

const defaultPath=new URL('../.env.local',import.meta.url);
const defaults={AGNES_IMAGE_API_URL:'https://api.agnes-ai.cn/v1/images/generations',AGNES_IMAGE_MODEL:'agnes-image-2.5-flash'};
export async function readConfig(path=defaultPath){
 const config={};let source='';
 try{source=await readFile(path,'utf8');}catch(err){if(err.code!=='ENOENT')throw err;}
 for(const line of source.split(/\r?\n/)){
  const match=line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);if(!match)continue;let value=match[2];
  if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'")))value=value.slice(1,-1);
  config[match[1]]=value;
 }
 return config;
}
export function publicConfig(config){const text=agnesTextConfig(config);return {text:{url:text.url,model:text.model,keyConfigured:!!text.key},image:{url:config.AGNES_IMAGE_API_URL||defaults.AGNES_IMAGE_API_URL,model:config.AGNES_IMAGE_MODEL||defaults.AGNES_IMAGE_MODEL,keyConfigured:!!config.AGNES_API_KEY}};}
function validate(section,old,keyName,urlName,modelName){
 if(!section||typeof section!=='object')throw new Error('请填写两个模型的配置。');
 const url=String(section.url||'').trim(),model=String(section.model||'').trim(),key=String(section.key||'').trim();
 let parsed;try{parsed=new URL(url);}catch{throw new Error('接口地址格式无效。');}
 if(parsed.protocol!=='https:'||parsed.username||parsed.password||/[\r\n"']/.test(url)||url.length>2000)throw new Error('接口地址应为 HTTPS 地址，不要在地址中包含密钥。');
 if(!model||model.length>120||/[\s"'\\]/.test(model))throw new Error('请填写有效的模型名称。');
 if(key&&(/[\s"'\\]/.test(key)||key.length>500))throw new Error('Key 格式不正确，请只粘贴密钥本身。');
 if(old[urlName]&&new URL(old[urlName]).origin!==parsed.origin&&old[keyName]&&!key)throw new Error('更换接口域名时，请同时填写对应服务的新 key。');
 return {[urlName]:url,[modelName]:model,...(key?{[keyName]:key}:{})};
}
export async function saveConfig(data,path=defaultPath){
 const existing=await readConfig(path);
 const textKey=String(data.text?.key||'').trim(),imageKey=String(data.image?.key||'').trim();
 if(textKey&&imageKey&&textKey!==imageKey)throw new Error('请为文字与图像填写相同的 Agnes key；也可只填其中一个。');
 const sharedKey=textKey||imageKey;
 const textExisting={...existing,AGNES_TEXT_API_URL:agnesTextConfig(existing).url};
 const updates={...validate({...data.text,key:sharedKey},textExisting,'AGNES_API_KEY','AGNES_TEXT_API_URL','AGNES_TEXT_MODEL'),...validate({...data.image,key:sharedKey},existing,'AGNES_API_KEY','AGNES_IMAGE_API_URL','AGNES_IMAGE_MODEL')};
 if(new URL(updates.AGNES_TEXT_API_URL).origin!==new URL(updates.AGNES_IMAGE_API_URL).origin)throw new Error('接口域名必须一致：文字与图像共用一个 Agnes key。');
 let source='';try{source=await readFile(path,'utf8');}catch(err){if(err.code!=='ENOENT')throw err;}
 const remaining={...updates},lines=source.split(/\r?\n/).map(line=>{const name=line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=/)?.[1];if(!name||!(name in updates))return line;delete remaining[name];return name+'='+updates[name];});
 for(const [name,value]of Object.entries(remaining))lines.push(name+'='+value);
 const filePath=path instanceof URL?fileURLToPath(path):path,temp=filePath+'.'+randomUUID()+'.tmp';
 try{await writeFile(temp,lines.join('\n').replace(/\n*$/,'\n'),{mode:0o600,flag:'wx'});await rename(temp,path);}catch(err){try{await unlink(temp);}catch{}throw err;}
 return publicConfig({...existing,...updates});
}
