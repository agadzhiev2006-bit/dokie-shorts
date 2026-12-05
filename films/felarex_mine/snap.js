const { chromium } = require('playwright');
const [html,out,...ts]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('ERR',e.message)); p.on('console',m=>console.log('LOG',m.text()));
await p.goto('file://'+html);await p.waitForTimeout(800);
for(const t of ts){const t0=Date.now();await p.evaluate(t=>render(t),+t);await p.screenshot({path:`${out}/s_${t}.jpg`,type:'jpeg',quality:80}); if(t===ts[0]) console.log('ms',Date.now()-t0);}
await b.close();})();
