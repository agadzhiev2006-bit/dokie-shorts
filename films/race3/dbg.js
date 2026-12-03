const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(800);
for(const [nm,code] of [['all',''],['nowall','drawWall=()=>{}'],['nocurt','drawCurtains=()=>{}'],['nostand','drawStands=()=>{}'],['notrack','drawTrack=()=>{}']]){
 await p.evaluate(c=>{eval(c); render(5.8);},code+';'); await p.screenshot({path:`/tmp/rv/d_${nm}.jpg`,type:'jpeg',quality:60});
 await p.reload(); await p.waitForTimeout(600);}
await b.close();})();
