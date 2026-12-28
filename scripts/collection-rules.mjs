export const collectionFields=['name','motif','shape','material','palette','secondary','avoid'];
export function normalizeCollection(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('请先填写并确认系列设定卡。');
 const card={};for(const key of collectionFields){if(value[key]!==undefined&&typeof value[key]!=='string')throw new Error('系列设定格式无效。');card[key]=(value[key]||'').trim();if(card[key].length>700)throw new Error('系列设定每项请控制在 700 字以内。');}
 if(['name','motif','shape','material','palette'].some(key=>!card[key]))throw new Error('请填写系列名称、主元素、共同造型、材质与配色后确认。');
 return card;
}
export function collectionInstructions(card){
 return '\nLOCKED COLLECTION DESIGN LANGUAGE (designer-reviewed, applies to EVERY item): '+JSON.stringify(card)+'\nPrioritize this confirmed card over broader inspiration and old sketches. Retain exactly the same dominant motif, characteristic contour/vein or texture pattern, metal family, finish and limited palette across all items. Reuse one recognizable motif geometry at different scales. Vary only category, placement, scale and functional arrangement, not the underlying design vocabulary. Secondary motifs are permitted only if explicitly listed in secondary; if empty, add none. Obey avoid. Never stack multiple unrelated symbols, ribbon bows, insects, flowers, tassels, pearl drops or extra gemstones merely because they appear in reference images. Reference images may inform execution only within this card. Keep clear hierarchy and readable contours, but do not impose minimalism if not requested. Keep matching neutral background, light, product-photography presentation across the collection. Jewelry remains physically plausible; do not claim manufacturability.\n';
}
