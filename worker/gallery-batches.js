// Self-contained so the local HTML can embed this without a build step.
export function galleryBatches(items){
 const groups=new Map();
 const time=value=>{const n=Date.parse(value);return Number.isFinite(n)?n:0;};
 const topic=g=>String(g.batchTheme||g.collection?.name||g.settings?.theme||g.name||'未命名主题').trim()||'未命名主题';
 const ordered=items.map((item,index)=>({item,index})).sort((a,b)=>time(a.item.createdAt)-time(b.item.createdAt)||a.index-b.index);
 let previous=null;
 for(const {item:g,index} of ordered){
  const theme=topic(g),stamp=time(g.createdAt),fingerprint=JSON.stringify([theme,g.signature||'',g.collectionId||'']);
  let id=g.batchId;
  if(!id){
   // Older records cannot reveal true click boundaries. Infer only adjacent,
   // matching briefs within 30 minutes, and disclose that in the interface.
   if(previous&&previous.fingerprint===fingerprint&&stamp&&previous.stamp&&stamp-previous.stamp<=30*60*1000)id=previous.id;
   else id='legacy-'+String(g.id||index);
   previous={id,fingerprint,stamp};
  }else previous=null;
  if(!groups.has(id))groups.set(id,{id,theme,startedAt:g.batchStartedAt||g.createdAt||'',inferred:!g.batchId,items:[]});
  groups.get(id).items.push(g);
 }
 return [...groups.values()].sort((a,b)=>time(b.startedAt)-time(a.startedAt));
}
