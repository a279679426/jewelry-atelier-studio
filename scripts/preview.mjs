import {createStudioServer} from './server.mjs';

const port=Number(process.env.PORT||4318);
const origin='http://localhost:'+port;
createStudioServer({origin,previewAssets:true})
 .listen(port,'127.0.0.1',()=>console.log('Local: '+origin));
