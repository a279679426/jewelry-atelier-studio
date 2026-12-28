export function agnesTextConfig(config){
 return {url:config.AGNES_TEXT_API_URL||new URL('/v1/chat/completions',config.AGNES_IMAGE_API_URL||'https://api.agnes-ai.cn').href,model:config.AGNES_TEXT_MODEL||'agnes-3.0-flash',key:config.AGNES_API_KEY};
}
